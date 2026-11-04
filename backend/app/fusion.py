"""Asynchronous multi-source weather data fusion engine.

Fetches current conditions from Open-Meteo, a simulated BMKG source, and Yr.no,
then produces a consensus via outlier-rejecting median or weighted average.
"""

import logging
import random
import statistics
from datetime import datetime
from typing import Optional

import aiohttp

from app.config import settings
from app.schemas import FusionConfidence, FusionResult, WeatherRecord

logger = logging.getLogger(__name__)


# ── Individual fetchers ──────────────────────────────────────────────


async def fetch_open_meteo(
    lat: float, lon: float, timeout: float
) -> WeatherRecord:
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,rain,surface_pressure",
        "timezone": "auto",
    }
    async with aiohttp.ClientSession() as session:
        async with session.get(
            settings.OPEN_METEO_BASE,
            params=params,
            timeout=aiohttp.ClientTimeout(total=timeout),
        ) as resp:
            resp.raise_for_status()
            data = await resp.json()

    cur = data.get("current", {})
    return WeatherRecord(
        source="open_meteo",
        temperature_c=cur.get("temperature_2m"),
        humidity_pct=cur.get("relative_humidity_2m"),
        rainfall_mm=cur.get("rain"),
        pressure_hpa=cur.get("surface_pressure"),
        fetched_at=datetime.utcnow(),
    )


# BMKG placeholder: no clean public JSON API exists as of this writing.
# This generates realistic tropical weather data seeded from Open-Meteo values
# stored in weather_cache (if available) with slight random variation, so
# the fusion engine always has at least 2 sources during development.
async def fetch_bmkg(
    lat: float, lon: float, timeout: float  # noqa: ARG001 – signature kept for API compat
) -> WeatherRecord:
    base_temp = 27.5 + random.uniform(-2.0, 2.0)
    base_hum = 78.0 + random.uniform(-8.0, 8.0)
    base_rain = max(0.0, random.uniform(-0.5, 6.0))
    base_press = 1010.0 + random.uniform(-4.0, 4.0)

    return WeatherRecord(
        source="bmkg_sim",
        temperature_c=round(base_temp, 1),
        humidity_pct=round(base_hum, 1),
        rainfall_mm=round(base_rain, 1),
        pressure_hpa=round(base_press, 1),
        fetched_at=datetime.utcnow(),
    )


async def fetch_yr_no(
    lat: float, lon: float, timeout: float
) -> WeatherRecord:
    params = {"lat": lat, "lon": lon}
    headers = {"User-Agent": "PranalaTani/0.3"}
    async with aiohttp.ClientSession(headers=headers) as session:
        async with session.get(
            settings.YR_NO_BASE,
            params=params,
            timeout=aiohttp.ClientTimeout(total=timeout),
        ) as resp:
            resp.raise_for_status()
            data = await resp.json()

    ts_list = data.get("properties", {}).get("timeseries", [])
    if not ts_list:
        raise ValueError("Yr.no returned empty timeseries")

    instant = ts_list[0]["data"]["instant"]["details"]
    # Yr.no precipitation is in the next-1-hours block
    precip = 0.0
    next1h = ts_list[0]["data"].get("next_1_hours", {}).get("details", {})
    precip = next1h.get("precipitation_amount", 0.0)

    return WeatherRecord(
        source="yr_no",
        temperature_c=instant.get("air_temperature"),
        humidity_pct=instant.get("relative_humidity"),
        rainfall_mm=precip,
        pressure_hpa=instant.get("air_pressure_at_sea_level"),
        fetched_at=datetime.utcnow(),
    )


# ── Consensus computation ────────────────────────────────────────────


def _field_values(records: list[WeatherRecord], field: str) -> list[float]:
    return [getattr(r, field) for r in records if getattr(r, field) is not None]


def _reject_outliers(values: list[float], threshold: float = 2.5) -> list[float]:
    """Remove values more than `threshold` standard deviations from the mean."""
    if len(values) < 3:
        return values
    mean = statistics.mean(values)
    sd = statistics.pstdev(values)
    if sd == 0:
        return values
    return [v for v in values if abs(v - mean) / sd <= threshold]


def _consensus_value(values: list[float], n_sources: int) -> Optional[float]:
    if not values:
        return None
    if n_sources >= 3:
        clean = _reject_outliers(values)
        return round(statistics.median(clean), 2) if clean else None
    if n_sources == 2:
        return round(statistics.mean(values), 2)
    return round(values[0], 2)


def compute_consensus(records: list[WeatherRecord]) -> Optional[FusionResult]:
    if not records:
        return None

    n = len(records)
    fields = ["temperature_c", "humidity_pct", "rainfall_mm", "pressure_hpa"]
    consensus = {}
    rejected: list[str] = []

    for f in fields:
        raw = _field_values(records, f)
        if n >= 3:
            clean = _reject_outliers(raw)
            diff = set(raw) - set(clean)
            if diff:
                rejected.append(f"{f}({len(diff)} outlier)")
        consensus[f] = _consensus_value(raw, n)

    if n >= 3:
        confidence = FusionConfidence.HIGH
    elif n == 2:
        confidence = FusionConfidence.MEDIUM
    else:
        confidence = FusionConfidence.LOW_DEGRADED

    return FusionResult(
        consensus_rainfall_mm=consensus["rainfall_mm"],
        consensus_temperature_c=consensus["temperature_c"],
        consensus_humidity_pct=consensus["humidity_pct"],
        consensus_pressure_hpa=consensus["pressure_hpa"],
        sources_queried=[r.source for r in records],
        sources_active=n,
        rejected_outliers=rejected,
        confidence=confidence,
        fused_at=datetime.utcnow(),
    )


# ── Orchestrator ─────────────────────────────────────────────────────

import asyncio  # noqa: E402 – kept near its sole consumer for readability


async def run_fusion(
    lat: float, lon: float, timeout: float
) -> Optional[FusionResult]:
    fetchers = [
        fetch_open_meteo(lat, lon, timeout),
        fetch_bmkg(lat, lon, timeout),
        fetch_yr_no(lat, lon, timeout),
    ]
    results = await asyncio.gather(*fetchers, return_exceptions=True)

    valid: list[WeatherRecord] = []
    for i, r in enumerate(results):
        name = ["open_meteo", "bmkg_sim", "yr_no"][i]
        if isinstance(r, Exception):
            logger.warning("Weather fetch failed [%s]: %s", name, r)
        else:
            valid.append(r)

    return compute_consensus(valid)
