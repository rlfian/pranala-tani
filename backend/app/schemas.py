"""PRANALA-TANI Shared Pydantic Schemas — Single Source of Truth for all data contracts."""

from __future__ import annotations

import uuid
from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, field_validator


# ── Enums ──────────────────────────────────────────────────────────────

class StatusLevel(str, Enum):
    NORMAL = "NORMAL"
    WASPADA = "WASPADA"
    SIAGA = "SIAGA"
    AWAS = "AWAS"


class FusionConfidence(str, Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW_DEGRADED = "LOW_DEGRADED"
    OFFLINE_SENSOR_ONLY = "OFFLINE_SENSOR_ONLY"


class ValidationStatus(str, Enum):
    PENDING = "PENDING"
    VALIDATED = "VALIDATED"
    DISMISSED = "DISMISSED"


class ScenarioTag(str, Enum):
    NORMAL = "normal"
    HUJAN_EKSTREM = "hujan_ekstrem"
    KERING = "kering_berkepanjangan"
    SENSOR_RUSAK = "sensor_rusak"


class RiskCategory(str, Enum):
    AMAN = "aman"
    WASPADA = "waspada"
    KRITIS = "kritis"


# ── Telemetry Ingress ─────────────────────────────────────────────────

class TelemetryPayload(BaseModel):
    """Data contract for sensor telemetry ingress (simulator or real ESP32)."""

    device_id: str = Field(..., min_length=1, max_length=64, examples=["node-sawah-01"])
    ts: datetime
    temperature_c: Optional[float] = Field(None, ge=-10, le=60)
    humidity_pct: Optional[float] = Field(None, ge=0, le=100)
    pressure_hpa: Optional[float] = Field(None, ge=800, le=1100)
    rainfall_mm: Optional[float] = Field(None, ge=0, le=500)
    soil_moisture_pct: Optional[float] = Field(None, ge=0, le=100)
    water_level_cm: Optional[float] = Field(None, ge=0, le=1000)
    battery_pct: Optional[int] = Field(None, ge=0, le=100)
    scenario_tag: Optional[ScenarioTag] = None
    source: str = Field(default="simulator", max_length=32)

    @field_validator("temperature_c", "humidity_pct", "pressure_hpa",
                     "rainfall_mm", "soil_moisture_pct", "water_level_cm",
                     mode="before")
    @classmethod
    def reject_sensor_fault(cls, v):
        """Mark obviously impossible values as None (sensor fault)."""
        if v is not None and (v != v):  # NaN check
            return None
        return v


# ── Weather Fusion ────────────────────────────────────────────────────

class WeatherRecord(BaseModel):
    """A single weather data point from one API source."""

    source: str
    temperature_c: Optional[float] = None
    humidity_pct: Optional[float] = None
    rainfall_mm: Optional[float] = None
    pressure_hpa: Optional[float] = None
    fetched_at: datetime = Field(default_factory=datetime.utcnow)


class FusionResult(BaseModel):
    """Consensus output from the multi-source weather fusion engine."""

    consensus_rainfall_mm: Optional[float] = None
    consensus_temperature_c: Optional[float] = None
    consensus_humidity_pct: Optional[float] = None
    consensus_pressure_hpa: Optional[float] = None
    sources_queried: list[str] = []
    sources_active: int = 0
    rejected_outliers: list[str] = []
    confidence: FusionConfidence = FusionConfidence.OFFLINE_SENSOR_ONLY
    fused_at: datetime = Field(default_factory=datetime.utcnow)


# ── Explainable AI (XAI) ─────────────────────────────────────────────

class RiskFactor(BaseModel):
    """One explainable factor contributing to the risk score."""

    faktor: str
    nilai_terukur: float
    ambang_batas: float
    satuan: str
    kontribusi_skor: int = Field(ge=0, le=100)
    kategori: RiskCategory
    deskripsi: str


class HumanValidation(BaseModel):
    """Human-in-the-loop verification state."""

    status: ValidationStatus = ValidationStatus.PENDING
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    channel: Optional[str] = None
    note: Optional[str] = None


class RiskEvaluation(BaseModel):
    """Full XAI risk evaluation output for dashboard and Telegram."""

    event_id: str = Field(default_factory=lambda: f"evt-{datetime.utcnow().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6]}")
    device_id: str
    ts: datetime = Field(default_factory=datetime.utcnow)
    status_level: StatusLevel
    skor_risiko: int = Field(ge=0, le=100)
    penjelasan: list[RiskFactor] = []
    fusion_metadata: Optional[FusionResult] = None
    rekomendasi_tindakan: str = ""
    human_validation: HumanValidation = Field(default_factory=HumanValidation)


# ── WebSocket Event Envelope ──────────────────────────────────────────

class WSEvent(BaseModel):
    """Envelope for all WebSocket messages from backend to frontend."""

    event_type: str  # "telemetry" | "risk_update" | "validation_update" | "fusion_update"
    payload: dict
    ts: datetime = Field(default_factory=datetime.utcnow)


# ── Telegram Callback ────────────────────────────────────────────────

class TelegramCallback(BaseModel):
    """Data contract for a Telegram inline button callback."""

    event_id: str
    action: str  # "VALIDATE" | "DISMISS"
    user_id: str
    username: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    note: Optional[str] = None
