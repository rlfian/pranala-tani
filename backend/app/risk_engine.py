"""Explainable AI rule-based risk engine for agricultural flood/drought risk.

Each risk factor has a clear threshold, measurement, and Indonesian-language
explanation so the dashboard can show *why* an alert was raised.
"""

import json
import logging
from datetime import datetime, timedelta
from typing import Optional

from app.database import get_db
from app.schemas import (
    FusionResult,
    RiskCategory,
    RiskEvaluation,
    RiskFactor,
    StatusLevel,
    TelemetryPayload,
)

logger = logging.getLogger(__name__)


# ── Factor evaluators ────────────────────────────────────────────────


async def _rainfall_3h(device_id: str) -> tuple[float, int]:
    """Sum rainfall_mm over the last 3 hours for the given device. Returns (total, score)."""
    threshold = 30.0
    max_score = 35
    cutoff = (datetime.utcnow() - timedelta(hours=3)).isoformat()

    async with get_db() as db:
        row = await db.execute_fetchall(
            "SELECT COALESCE(SUM(rainfall_mm), 0) AS total "
            "FROM telemetry WHERE device_id = ? AND ts >= ? AND rainfall_mm IS NOT NULL",
            (device_id, cutoff),
        )
    total = float(row[0][0]) if row else 0.0
    ratio = min(total / threshold, 1.0) if threshold else 0.0
    score = round(ratio * max_score)
    return total, score


async def _water_level_rise(device_id: str, current_level: Optional[float]) -> tuple[float, int]:
    """Rate of water level rise (cm/hr) by comparing current vs 1 hour ago."""
    threshold = 5.0
    max_score = 25
    if current_level is None:
        return 0.0, 0

    cutoff = (datetime.utcnow() - timedelta(hours=1)).isoformat()
    async with get_db() as db:
        rows = await db.execute_fetchall(
            "SELECT water_level_cm FROM telemetry "
            "WHERE device_id = ? AND ts <= ? AND water_level_cm IS NOT NULL "
            "ORDER BY ts DESC LIMIT 1",
            (device_id, cutoff),
        )
    if not rows or rows[0][0] is None:
        return 0.0, 0

    previous = float(rows[0][0])
    rise = max(current_level - previous, 0.0)
    ratio = min(rise / threshold, 1.0)
    return round(rise, 2), round(ratio * max_score)


def _soil_saturation(soil_moisture: Optional[float]) -> tuple[float, int]:
    threshold = 75.0
    max_score = 20
    if soil_moisture is None:
        return 0.0, 0
    if soil_moisture < threshold:
        return soil_moisture, 0
    overshoot = (soil_moisture - threshold) / (100.0 - threshold)
    return soil_moisture, round(min(overshoot, 1.0) * max_score)


def _extreme_temperature(temp: Optional[float]) -> tuple[float, int]:
    max_score = 10
    if temp is None:
        return 0.0, 0
    if 18.0 <= temp <= 38.0:
        return temp, 0
    # Distance from safe band
    if temp < 18.0:
        severity = min((18.0 - temp) / 10.0, 1.0)
    else:
        severity = min((temp - 38.0) / 10.0, 1.0)
    return temp, round(severity * max_score)


def _low_pressure(pressure: Optional[float]) -> tuple[float, int]:
    threshold = 1005.0
    max_score = 10
    if pressure is None:
        return 0.0, 0
    if pressure >= threshold:
        return pressure, 0
    deficit = min((threshold - pressure) / 15.0, 1.0)
    return pressure, round(deficit * max_score)


# ── Category helper ──────────────────────────────────────────────────


def _risk_cat(score: int, max_score: int) -> RiskCategory:
    ratio = score / max_score if max_score else 0
    if ratio >= 0.6:
        return RiskCategory.KRITIS
    if ratio >= 0.3:
        return RiskCategory.WASPADA
    return RiskCategory.AMAN


# ── Main evaluate function ───────────────────────────────────────────


async def evaluate(
    telemetry: TelemetryPayload,
    fusion: Optional[FusionResult],
) -> RiskEvaluation:
    factors: list[RiskFactor] = []

    # 1 — Akumulasi hujan 3 jam
    rain_total, rain_score = await _rainfall_3h(telemetry.device_id)
    factors.append(RiskFactor(
        faktor="akumulasi_hujan_3_jam",
        nilai_terukur=rain_total,
        ambang_batas=30.0,
        satuan="mm",
        kontribusi_skor=rain_score,
        kategori=_risk_cat(rain_score, 35),
        deskripsi=f"Total hujan 3 jam terakhir {rain_total:.1f} mm (ambang: 30 mm).",
    ))

    # 2 — Laju kenaikan air
    rise, rise_score = await _water_level_rise(telemetry.device_id, telemetry.water_level_cm)
    factors.append(RiskFactor(
        faktor="laju_kenaikan_air",
        nilai_terukur=rise,
        ambang_batas=5.0,
        satuan="cm/jam",
        kontribusi_skor=rise_score,
        kategori=_risk_cat(rise_score, 25),
        deskripsi=f"Kenaikan muka air {rise:.1f} cm dalam 1 jam terakhir.",
    ))

    # 3 — Saturasi kelembapan tanah
    sm_val, sm_score = _soil_saturation(telemetry.soil_moisture_pct)
    factors.append(RiskFactor(
        faktor="saturasi_kelembapan_tanah",
        nilai_terukur=sm_val,
        ambang_batas=75.0,
        satuan="%",
        kontribusi_skor=sm_score,
        kategori=_risk_cat(sm_score, 20),
        deskripsi=f"Kelembapan tanah {sm_val:.1f}% (ambang saturasi: 75%).",
    ))

    # 4 — Suhu ekstrem
    temp_val, temp_score = _extreme_temperature(telemetry.temperature_c)
    factors.append(RiskFactor(
        faktor="suhu_ekstrem",
        nilai_terukur=temp_val,
        ambang_batas=38.0,
        satuan="°C",
        kontribusi_skor=temp_score,
        kategori=_risk_cat(temp_score, 10),
        deskripsi=f"Suhu {temp_val:.1f}°C (rentang aman: 18–38°C).",
    ))

    # 5 — Tekanan atmosfer rendah
    press_val, press_score = _low_pressure(telemetry.pressure_hpa)
    factors.append(RiskFactor(
        faktor="tekanan_atmosfer_rendah",
        nilai_terukur=press_val,
        ambang_batas=1005.0,
        satuan="hPa",
        kontribusi_skor=press_score,
        kategori=_risk_cat(press_score, 10),
        deskripsi=f"Tekanan {press_val:.1f} hPa (ambang rendah: 1005 hPa).",
    ))

    skor = min(sum(f.kontribusi_skor for f in factors), 100)

    if skor < 30:
        level = StatusLevel.NORMAL
    elif skor < 60:
        level = StatusLevel.WASPADA
    elif skor < 85:
        level = StatusLevel.SIAGA
    else:
        level = StatusLevel.AWAS

    rekomendasi = _build_rekomendasi(factors, level)

    evaluation = RiskEvaluation(
        device_id=telemetry.device_id,
        status_level=level,
        skor_risiko=skor,
        penjelasan=factors,
        fusion_metadata=fusion,
        rekomendasi_tindakan=rekomendasi,
    )

    await _persist_risk_event(evaluation)
    return evaluation


# Alias for backward compatibility
evaluate_risk = evaluate



# ── Recommendation builder ───────────────────────────────────────────


def _build_rekomendasi(factors: list[RiskFactor], level: StatusLevel) -> str:
    if level == StatusLevel.NORMAL:
        return "Kondisi normal. Lanjutkan operasi seperti biasa."

    # Sort by contribution descending, pick top concerns
    top = sorted(factors, key=lambda f: f.kontribusi_skor, reverse=True)
    lines: list[str] = []

    for f in top:
        if f.kontribusi_skor == 0:
            continue
        if f.faktor == "akumulasi_hujan_3_jam":
            lines.append("• Kurangi irigasi dan periksa drainase — curah hujan tinggi terdeteksi.")
        elif f.faktor == "laju_kenaikan_air":
            lines.append("• Pantau ketinggian air secara intensif — kenaikan muka air cepat.")
        elif f.faktor == "saturasi_kelembapan_tanah":
            lines.append("• Hentikan irigasi — tanah sudah jenuh air, risiko genangan.")
        elif f.faktor == "suhu_ekstrem":
            lines.append("• Aktifkan perlindungan tanaman terhadap suhu ekstrem.")
        elif f.faktor == "tekanan_atmosfer_rendah":
            lines.append("• Waspadai potensi cuaca buruk — tekanan atmosfer rendah.")

    if level in (StatusLevel.SIAGA, StatusLevel.AWAS):
        lines.append("• SEGERA laporkan ke petugas lapangan dan siapkan evakuasi jika diperlukan.")

    return "\n".join(lines) if lines else "Tidak ada rekomendasi spesifik."


# ── Persistence ──────────────────────────────────────────────────────


async def _persist_risk_event(ev: RiskEvaluation) -> None:
    try:
        async with get_db() as db:
            await db.execute(
                "INSERT OR IGNORE INTO risk_events "
                "(event_id, device_id, ts, status_level, skor_risiko, penjelasan, fusion_metadata, rekomendasi) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    ev.event_id,
                    ev.device_id,
                    ev.ts.isoformat(),
                    ev.status_level.value,
                    ev.skor_risiko,
                    json.dumps([f.model_dump() for f in ev.penjelasan], default=str),
                    ev.fusion_metadata.model_dump_json() if ev.fusion_metadata else None,
                    ev.rekomendasi_tindakan,
                ),
            )
            await db.commit()
    except Exception:
        logger.exception("Failed to persist risk event %s", ev.event_id)
