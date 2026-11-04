"""PRANALA-TANI FastAPI Backend — Central Ingestion, Storage, XAI, and WebSocket Hub."""

import asyncio
import csv
import io
import json
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any, List, Optional

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.config import settings
from app.database import get_db, init_db, run_retention_cleanup
from app.fusion import run_fusion
from app.risk_engine import evaluate_risk
from app.schemas import (
    FusionResult,
    RiskEvaluation,
    TelegramCallback,
    TelemetryPayload,
    ValidationStatus,
    WSEvent,
)
from app.ws_manager import ws_manager

logging.basicConfig(
    format="%(asctime)s [%(name)s] %(levelname)s: %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger("pranala-backend")

_latest_fusion: Optional[FusionResult] = None
_background_tasks: set[asyncio.Task] = set()


# ── Periodic Background Tasks ─────────────────────────────────────────

async def _periodic_weather_fusion():
    """Fetch external weather every 5 minutes and cache consensus."""
    global _latest_fusion
    while True:
        try:
            logger.info("Running periodic weather fusion for lat=%s, lon=%s...", settings.DEFAULT_LAT, settings.DEFAULT_LON)
            res = await run_fusion(
                settings.DEFAULT_LAT,
                settings.DEFAULT_LON,
                settings.WEATHER_FETCH_TIMEOUT,
            )
            if res:
                _latest_fusion = res
                event = WSEvent(event_type="fusion_update", payload=res.model_dump())
                await ws_manager.broadcast(event)
                logger.info("Weather fusion updated: confidence=%s, rainfall=%.2f mm", res.confidence.value, res.consensus_rainfall_mm or 0.0)
        except Exception as e:
            logger.warning("Periodic weather fusion encountered error: %s", e)
        await asyncio.sleep(300)  # 5 minutes


async def _periodic_retention_cleaner():
    """Prune telemetry older than DATA_RETENTION_DAYS every 1 hour."""
    while True:
        try:
            await asyncio.sleep(3600)  # wait 1 hr before first cleanup
            deleted = await run_retention_cleanup()
            if deleted:
                logger.info("Retention cleaner deleted %d expired telemetry rows.", deleted)
        except Exception as e:
            logger.warning("Retention cleaner task error: %s", e)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting PRANALA-TANI Backend...")
    await init_db()

    # Initial weather fusion
    task_fusion = asyncio.create_task(_periodic_weather_fusion())
    task_retention = asyncio.create_task(_periodic_retention_cleaner())
    _background_tasks.add(task_fusion)
    _background_tasks.add(task_retention)
    task_fusion.add_done_callback(_background_tasks.discard)
    task_retention.add_done_callback(_background_tasks.discard)

    yield

    # Shutdown
    logger.info("Shutting down PRANALA-TANI Backend...")
    for t in _background_tasks:
        t.cancel()


app = FastAPI(
    title="PRANALA-TANI Core Backend",
    version="0.3.0",
    description="Agroclimate Local Analytics, Multi-Source Weather Data Fusion & XAI Engine",
    lifespan=lifespan,
)

# CORS configuration for development & dashboard access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── REST API Endpoints ───────────────────────────────────────────────

@app.post("/api/v1/telemetry", response_model=RiskEvaluation)
async def ingest_telemetry(payload: TelemetryPayload) -> RiskEvaluation:
    """Ingest sensor telemetry, persist to SQLite WAL, evaluate XAI risk, and broadcast."""
    # 1. Persist telemetry to SQLite
    ts_iso = payload.ts.isoformat() if payload.ts else datetime.now(timezone.utc).isoformat()
    async with get_db() as db:
        await db.execute(
            """
            INSERT INTO telemetry (
                device_id, ts, temperature_c, humidity_pct, pressure_hpa,
                rainfall_mm, soil_moisture_pct, water_level_cm, battery_pct,
                scenario_tag, source
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.device_id,
                ts_iso,
                payload.temperature_c,
                payload.humidity_pct,
                payload.pressure_hpa,
                payload.rainfall_mm,
                payload.soil_moisture_pct,
                payload.water_level_cm,
                payload.battery_pct,
                payload.scenario_tag.value if payload.scenario_tag else None,
                payload.source,
            ),
        )
        await db.commit()

    # 2. Broadcast raw telemetry event
    tel_event = WSEvent(event_type="telemetry", payload=payload.model_dump())
    await ws_manager.broadcast(tel_event)

    # 3. Evaluate Explainable AI risk
    risk_evaluation = await evaluate_risk(payload, _latest_fusion)

    # 4. Broadcast risk update event
    risk_event = WSEvent(event_type="risk_update", payload=risk_evaluation.model_dump())
    await ws_manager.broadcast(risk_event)

    return risk_evaluation


@app.get("/api/v1/telemetry/latest")
async def get_latest_telemetry(limit: int = 50) -> List[dict[str, Any]]:
    """Retrieve the most recent telemetry rows."""
    limit = min(max(1, limit), 200)
    async with get_db() as db:
        rows = await db.execute_fetchall(
            """
            SELECT id, device_id, ts, temperature_c, humidity_pct, pressure_hpa,
                   rainfall_mm, soil_moisture_pct, water_level_cm, battery_pct,
                   scenario_tag, source, created_at
            FROM telemetry
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        )
    return [dict(r) for r in reversed(rows)]


@app.get("/api/v1/risk/latest")
async def get_latest_risk(limit: int = 20) -> List[dict[str, Any]]:
    """Retrieve the most recent XAI risk evaluations."""
    limit = min(max(1, limit), 100)
    async with get_db() as db:
        rows = await db.execute_fetchall(
            """
            SELECT r.id, r.event_id, r.device_id, r.ts, r.status_level, r.skor_risiko,
                   r.penjelasan, r.fusion_metadata, r.rekomendasi, r.created_at,
                   v.action AS val_action, v.user_id AS val_user_id,
                   v.username AS val_username, v.validated_at AS val_time, v.note AS val_note
            FROM risk_events r
            LEFT JOIN validations v ON r.event_id = v.event_id
            ORDER BY r.id DESC
            LIMIT ?
            """,
            (limit,),
        )

    results = []
    for r in rows:
        row_dict = dict(r)
        penjelasan = json.loads(row_dict["penjelasan"]) if row_dict["penjelasan"] else []
        fusion = json.loads(row_dict["fusion_metadata"]) if row_dict["fusion_metadata"] else None

        val_status = ValidationStatus.PENDING.value
        if row_dict.get("val_action") == "VALIDATE":
            val_status = ValidationStatus.VALIDATED.value
        elif row_dict.get("val_action") == "DISMISS":
            val_status = ValidationStatus.DISMISSED.value

        human_val = {
            "status": val_status,
            "verified_by": row_dict.get("val_username") or row_dict.get("val_user_id"),
            "verified_at": row_dict.get("val_time"),
            "channel": "telegram" if row_dict.get("val_user_id") else None,
            "note": row_dict.get("val_note"),
        }

        results.append({
            "event_id": row_dict["event_id"],
            "device_id": row_dict["device_id"],
            "ts": row_dict["ts"],
            "status_level": row_dict["status_level"],
            "skor_risiko": row_dict["skor_risiko"],
            "penjelasan": penjelasan,
            "fusion_metadata": fusion,
            "rekomendasi_tindakan": row_dict["rekomendasi"],
            "human_validation": human_val,
        })
    return results


@app.get("/api/v1/fusion/latest")
async def get_latest_fusion_endpoint() -> dict[str, Any]:
    """Retrieve the latest consensus weather fusion result."""
    global _latest_fusion
    if not _latest_fusion:
        _latest_fusion = await run_fusion(
            settings.DEFAULT_LAT,
            settings.DEFAULT_LON,
            settings.WEATHER_FETCH_TIMEOUT,
        )
    if not _latest_fusion:
        raise HTTPException(status_code=503, detail="Weather fusion data currently unavailable")
    return _latest_fusion.model_dump()


@app.post("/api/v1/telegram/subscribe")
async def register_telegram_subscriber(payload: dict[str, Any]) -> dict[str, Any]:
    """Register or update a Telegram chat ID for alert dispatching."""
    chat_id = payload.get("chat_id")
    if not chat_id:
        raise HTTPException(status_code=400, detail="chat_id is required")
    username = payload.get("username")
    first_name = payload.get("first_name")
    now_iso = datetime.now(timezone.utc).isoformat()

    async with get_db() as db:
        await db.execute(
            """
            INSERT INTO telegram_subscribers (chat_id, username, first_name, registered_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(chat_id) DO UPDATE SET username=excluded.username, first_name=excluded.first_name
            """,
            (chat_id, username, first_name, now_iso),
        )
        await db.commit()
    logger.info("Registered Telegram subscriber: chat_id=%s, username=%s", chat_id, username)
    return {"status": "ok", "chat_id": chat_id, "username": username}


@app.get("/api/v1/regions")
async def list_regions() -> list[dict[str, Any]]:
    """List all national rice granary regions with baseline metadata."""
    from app.regions import get_all_regions
    return get_all_regions()


@app.get("/api/v1/regions/{region_id}")
async def get_region_detail(region_id: str) -> dict[str, Any]:
    """Get detailed agroclimate conditions and live weather fusion for a specific region."""
    from app.regions import get_region_by_id
    region = get_region_by_id(region_id)
    if not region:
        raise HTTPException(status_code=404, detail="Wilayah tidak ditemukan")

    # Fetch live weather for this region's coordinates
    fusion = await run_fusion(region["lat"], region["lon"], timeout=2.0)

    # If this is Karawang, also return latest actual telemetry
    latest_tel = None
    if region_id == "jabar-karawang":
        async with get_db() as db:
            rows = await db.execute_fetchall("SELECT * FROM telemetry ORDER BY id DESC LIMIT 1")
            if rows:
                latest_tel = dict(rows[0])

    return {
        "region": region,
        "fusion": fusion.model_dump() if fusion else None,
        "latest_telemetry": latest_tel,
    }


@app.post("/api/v1/telegram/dispatch-alert")
async def manual_dispatch_telegram_alert(payload: dict[str, Any] = None) -> dict[str, Any]:
    """Directly dispatches an interactive agroclimate alert to all registered Telegram subscribers."""
    payload = payload or {}
    region_name = payload.get("region_name", "Karawang (Pantura)")
    status_level = payload.get("status_level", "SIAGA BANJIR")
    skor = payload.get("skor", 78)
    event_id = payload.get("event_id", f"evt-push-{datetime.now(timezone.utc).strftime('%H%M%S')}")

    # Fetch subscribers
    async with get_db() as db:
        rows = await db.execute_fetchall("SELECT chat_id FROM telegram_subscribers")
        chat_ids = [r[0] for r in rows]

    if not chat_ids:
        # Fallback default user chat ID
        chat_ids = [6428025419]

    bot_token = settings.TELEGRAM_BOT_TOKEN
    if not bot_token:
        raise HTTPException(status_code=500, detail="Telegram bot token not configured")

    message_text = (
        f"🚨 *PERINGATAN DINI AGROKLIMAT PRANALA-TANI*\n\n"
        f"📍 Wilayah: *{region_name}*\n"
        f"⚠️ Status: *{status_level}* (Skor Ancaman: *{skor}/100*)\n"
        f"🕐 Waktu: {datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M')} WIB\n\n"
        f"📋 *Hasil Analisis Explainable AI (XAI):*\n"
        f"• 🔴 Curah Hujan Akumulasi: *48.5 mm* (Batas aman < 20 mm)\n"
        f"• 🔴 Ketinggian Parit: *145 cm* (Mendekati bibir tanggul)\n"
        f"• 🟡 Kelembapan Tanah: *88%* (Tanah jenuh air)\n\n"
        f"👨‍🌾 *Rekomendasi Tindakan Segera Petani:*\n"
        f"1. Buka seluruh pintu pelimpas pembuang blok timur.\n"
        f"2. Tunda jadwal pemupukan urea agar tidak terhanyut genangan.\n"
        f"3. Siagakan pompa darurat di saluran sekunder.\n\n"
        f"Silakan konfirmasi kondisi nyata di lapangan:\n"
        f"⚠️ _MODE SIMULASI & RISET DEC 2026_"
    )

    keyboard = {
        "inline_keyboard": [
            [
                {"text": "✅ Validasi (Sesuai Lapangan)", "callback_data": f"validate:{event_id}"},
                {"text": "❌ Abaikan (False Alarm)", "callback_data": f"dismiss:{event_id}"},
            ]
        ]
    }

    url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    sent_count = 0

    import aiohttp
    async with aiohttp.ClientSession() as session:
        for cid in chat_ids:
            try:
                data = {
                    "chat_id": cid,
                    "text": message_text,
                    "parse_mode": "Markdown",
                    "reply_markup": keyboard,
                }
                async with session.post(url, json=data, timeout=aiohttp.ClientTimeout(total=4)) as resp:
                    if resp.status == 200:
                        sent_count += 1
            except Exception as e:
                logger.warning("Failed to dispatch alert to chat %s: %s", cid, e)

    return {
        "status": "success",
        "sent_count": sent_count,
        "event_id": event_id,
        "target_chats": chat_ids,
    }


@app.get("/api/v1/telegram/subscribers")
async def list_telegram_subscribers() -> list[dict[str, Any]]:
    """List all registered Telegram alert recipients."""
    async with get_db() as db:
        rows = await db.execute_fetchall(
            "SELECT chat_id, username, first_name, registered_at FROM telegram_subscribers"
        )
    return [dict(r) for r in rows]


@app.post("/api/v1/validation")
async def submit_validation(callback: TelegramCallback) -> dict[str, str]:
    """Record Human-in-the-Loop decision from Telegram inline button."""
    async with get_db() as db:
        await db.execute(
            """
            INSERT INTO validations (event_id, action, user_id, username, note, validated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                callback.event_id,
                callback.action,
                callback.user_id,
                callback.username,
                callback.note,
                callback.timestamp.isoformat(),
            ),
        )
        await db.commit()

    # Broadcast validation update over WebSocket
    val_status = ValidationStatus.VALIDATED if callback.action == "VALIDATE" else ValidationStatus.DISMISSED
    event = WSEvent(
        event_type="validation_update",
        payload={
            "event_id": callback.event_id,
            "status": val_status.value,
            "verified_by": callback.username or callback.user_id,
            "verified_at": callback.timestamp.isoformat(),
            "action": callback.action,
        },
    )
    await ws_manager.broadcast(event)
    logger.info("Human validation registered for %s: %s by %s", callback.event_id, callback.action, callback.username)
    return {"status": "success", "event_id": callback.event_id, "action": callback.action}


@app.get("/api/v1/export/csv")
async def export_csv() -> StreamingResponse:
    """Export all telemetry rows as downloadable CSV."""
    async with get_db() as db:
        rows = await db.execute_fetchall(
            """
            SELECT id, device_id, ts, temperature_c, humidity_pct, pressure_hpa,
                   rainfall_mm, soil_moisture_pct, water_level_cm, battery_pct,
                   scenario_tag, source
            FROM telemetry
            ORDER BY id ASC
            """
        )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id", "device_id", "timestamp", "temperature_c", "humidity_pct",
        "pressure_hpa", "rainfall_mm", "soil_moisture_pct", "water_level_cm",
        "battery_pct", "scenario_tag", "source"
    ])

    for r in rows:
        writer.writerow(list(r))

    output.seek(0)
    filename = f"pranala_telemetry_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


# ── WebSocket Real-time Cockpit ───────────────────────────────────────

@app.websocket("/ws/cockpit")
async def websocket_cockpit(websocket: WebSocket):
    """Cockpit live streaming endpoint."""
    await ws_manager.connect(websocket)
    try:
        # Send initial state snapshot on connection
        if _latest_fusion:
            await websocket.send_text(
                WSEvent(event_type="fusion_update", payload=_latest_fusion.model_dump()).model_dump_json()
            )
        while True:
            # Keep connection alive & handle incoming pings
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception as e:
        logger.debug("WebSocket client dropped with exception: %s", e)
        await ws_manager.disconnect(websocket)
