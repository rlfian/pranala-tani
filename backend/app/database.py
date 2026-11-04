"""Async SQLite database manager with WAL mode and retention cleanup."""

import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from pathlib import Path
from typing import AsyncIterator

import aiosqlite

from app.config import settings

logger = logging.getLogger(__name__)

_DB_PATH: str = ""

_CREATE_TABLES = """
CREATE TABLE IF NOT EXISTS telemetry (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id       TEXT    NOT NULL,
    ts              TEXT    NOT NULL,
    temperature_c   REAL,
    humidity_pct    REAL,
    pressure_hpa    REAL,
    rainfall_mm     REAL,
    soil_moisture_pct REAL,
    water_level_cm  REAL,
    battery_pct     INTEGER,
    scenario_tag    TEXT,
    source          TEXT,
    created_at      TEXT    DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS risk_events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id        TEXT    UNIQUE NOT NULL,
    device_id       TEXT    NOT NULL,
    ts              TEXT    NOT NULL,
    status_level    TEXT    NOT NULL,
    skor_risiko     INTEGER NOT NULL,
    penjelasan      TEXT,
    fusion_metadata TEXT,
    rekomendasi     TEXT,
    created_at      TEXT    DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS validations (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id        TEXT    NOT NULL,
    action          TEXT    NOT NULL,
    user_id         TEXT,
    username        TEXT,
    note            TEXT,
    validated_at    TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS weather_cache (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    source          TEXT    NOT NULL,
    temperature_c   REAL,
    humidity_pct    REAL,
    rainfall_mm     REAL,
    pressure_hpa    REAL,
    fetched_at      TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS telegram_subscribers (
    chat_id         INTEGER PRIMARY KEY,
    username        TEXT,
    first_name      TEXT,
    registered_at   TEXT    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_telemetry_device_ts ON telemetry(device_id, ts);
CREATE INDEX IF NOT EXISTS idx_risk_events_event_id ON risk_events(event_id);
"""


def _resolve_db_path() -> str:
    """Extract the file path from a SQLite URL like 'sqlite:///./data/foo.db'."""
    url = settings.DATABASE_URL
    if url.startswith("sqlite:///"):
        raw = url[len("sqlite:///"):]
    else:
        raw = url
    # Resolve relative to project root (two levels up from this file)
    path = Path(__file__).resolve().parents[2] / raw
    path.parent.mkdir(parents=True, exist_ok=True)
    return str(path)


async def init_db() -> None:
    """Create tables and enable WAL journal mode."""
    global _DB_PATH
    _DB_PATH = _resolve_db_path()
    logger.info("Database path: %s", _DB_PATH)
    async with aiosqlite.connect(_DB_PATH) as db:
        await db.execute("PRAGMA journal_mode=WAL;")
        await db.executescript(_CREATE_TABLES)
        await db.commit()
    logger.info("Database tables initialised.")


@asynccontextmanager
async def get_db() -> AsyncIterator[aiosqlite.Connection]:
    """Yield an async SQLite connection with row_factory enabled."""
    db = await aiosqlite.connect(_DB_PATH)
    db.row_factory = aiosqlite.Row
    try:
        yield db
    finally:
        await db.close()


async def run_retention_cleanup() -> int:
    """Delete telemetry rows older than DATA_RETENTION_DAYS. Returns deleted count."""
    cutoff = (datetime.utcnow() - timedelta(days=settings.DATA_RETENTION_DAYS)).isoformat()
    async with get_db() as db:
        cursor = await db.execute("DELETE FROM telemetry WHERE ts < ?", (cutoff,))
        deleted = cursor.rowcount
        await db.commit()
    if deleted:
        logger.info("Retention cleanup: removed %d stale telemetry rows.", deleted)
    return deleted
