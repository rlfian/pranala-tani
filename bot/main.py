"""PRANALA-TANI Telegram Bot — receives risk alerts, dispatches to farmers, collects validation."""

import asyncio
import logging
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import aiohttp
from dotenv import load_dotenv
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update
from telegram.ext import (
    Application,
    CallbackQueryHandler,
    CommandHandler,
    ContextTypes,
)

# ── Config ───────────────────────────────────────────────────────────────

# .env sits one level up from bot/
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
if not TOKEN:
    sys.exit("TELEGRAM_BOT_TOKEN not set in .env")

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")
POLL_INTERVAL = 10  # seconds between risk polling

logging.basicConfig(
    format="%(asctime)s [%(name)s] %(levelname)s: %(message)s",
    level=logging.INFO,
)
log = logging.getLogger("pranala-bot")

# In-memory stores — acceptable for a single-process polling bot
_alert_chat_ids: set[int] = set()
_alerted_events: set[str] = set()

# ── Emoji mapping ────────────────────────────────────────────────────────

STATUS_EMOJI = {
    "NORMAL": "🟢",
    "WASPADA": "🟡",
    "SIAGA": "🟠",
    "AWAS": "🔴",
}


# ── Alert Formatter ─────────────────────────────────────────────────────

def format_alert(risk: dict) -> str:
    status = risk.get("status_level", "NORMAL")
    emoji = STATUS_EMOJI.get(status, "⚪")
    skor = risk.get("skor_risiko", 0)
    device = risk.get("device_id", "?")
    ts = risk.get("ts", "?")

    lines = [
        f"{emoji} *STATUS: {status}*",
        f"📊 Skor Risiko: *{skor}/100*",
        f"📡 Device: `{device}`",
        f"🕐 Waktu: {ts}",
        "",
    ]

    penjelasan = risk.get("penjelasan", [])
    if penjelasan:
        lines.append("📋 *Faktor Risiko:*")
        for f in penjelasan[:5]:
            cat_emoji = {"aman": "🟢", "waspada": "🟡", "kritis": "🔴"}.get(f.get("kategori", ""), "⚪")
            lines.append(
                f"  {cat_emoji} {f['faktor']}: {f['nilai_terukur']} {f['satuan']} "
                f"(ambang: {f['ambang_batas']})"
            )
        lines.append("")

    rekom = risk.get("rekomendasi_tindakan", "")
    if rekom:
        lines.append(f"🎯 *Rekomendasi:*\n{rekom}")
        lines.append("")

    lines.append("⚠️ _DATA SIMULASI — bukan data produksi_")
    return "\n".join(lines)


def alert_keyboard(event_id: str) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup([
        [
            InlineKeyboardButton("✅ Validasi", callback_data=f"validate:{event_id}"),
            InlineKeyboardButton("❌ Abaikan", callback_data=f"dismiss:{event_id}"),
        ]
    ])


# ── Send alert to all registered chats ──────────────────────────────────

async def send_alert(app: Application, risk: dict):
    event_id = risk.get("event_id", "unknown")
    text = format_alert(risk)
    keyboard = alert_keyboard(event_id)

    for chat_id in list(_alert_chat_ids):
        try:
            await app.bot.send_message(
                chat_id=chat_id,
                text=text,
                parse_mode="Markdown",
                reply_markup=keyboard,
            )
            log.info("Alert %s sent to chat %s", event_id, chat_id)
        except Exception:
            log.exception("Failed to send alert to chat %s", chat_id)


# ── Command Handlers ────────────────────────────────────────────────────

async def cmd_start(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    chat_id = update.effective_chat.id
    _alert_chat_ids.add(chat_id)
    log.info("Chat %s registered for alerts", chat_id)

    await update.message.reply_text(
        "🌾 *Selamat datang di PRANALA-TANI Bot!*\n\n"
        "Bot ini mengirimkan peringatan dini banjir & kekeringan "
        "berdasarkan data sensor IoT dan cuaca.\n\n"
        "🔔 Anda akan menerima notifikasi otomatis saat risiko tinggi terdeteksi.\n\n"
        "Perintah tersedia:\n"
        "  /status — Lihat evaluasi risiko terkini\n"
        "  /start  — Daftarkan chat ini untuk notifikasi\n\n"
        "⚠️ _DATA SIMULASI — bukan data produksi_",
        parse_mode="Markdown",
    )


async def cmd_status(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    url = f"{BACKEND_URL}/api/v1/risk/latest"
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as resp:
                if resp.status != 200:
                    await update.message.reply_text(
                        f"⚠️ Backend tidak merespons (HTTP {resp.status}).\n"
                        "Pastikan backend sedang berjalan."
                    )
                    return
                risk = await resp.json()
    except Exception:
        log.exception("Failed to fetch /risk/latest")
        await update.message.reply_text(
            "⚠️ Gagal menghubungi backend.\n"
            "Pastikan server berjalan di " + BACKEND_URL
        )
        return

    text = format_alert(risk)
    event_id = risk.get("event_id", "unknown")
    await update.message.reply_text(
        text,
        parse_mode="Markdown",
        reply_markup=alert_keyboard(event_id),
    )


# ── Callback Query Handler ──────────────────────────────────────────────

async def handle_callback(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    data = query.data or ""

    if ":" not in data:
        await query.answer("Format tidak dikenal.")
        return

    action_raw, event_id = data.split(":", 1)
    action = "VALIDATE" if action_raw == "validate" else "DISMISS"

    user = query.from_user
    username = user.username or user.full_name or str(user.id)

    payload = {
        "event_id": event_id,
        "action": action,
        "user_id": str(user.id),
        "username": username,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    url = f"{BACKEND_URL}/api/v1/validation"
    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(
                url,
                json=payload,
                timeout=aiohttp.ClientTimeout(total=5),
            ) as resp:
                if resp.status not in (200, 201):
                    log.warning("Validation POST returned %s", resp.status)
    except Exception:
        log.exception("Failed to POST validation")

    if action == "VALIDATE":
        confirmation = f"✅ Divalidasi oleh @{username}"
    else:
        confirmation = f"❌ Diabaikan oleh @{username}"

    # Edit original message to show confirmation below
    try:
        original_text = query.message.text or ""
        await query.edit_message_text(
            text=original_text + f"\n\n─────────────────\n{confirmation}",
            parse_mode=None,  # strip markdown to avoid parse errors on edited text
        )
    except Exception:
        log.exception("Failed to edit callback message")

    await query.answer(confirmation)


# ── Background Risk Poller ───────────────────────────────────────────────

async def risk_poller(app: Application):
    """Polls backend for high-risk events and dispatches alerts for new ones."""
    await asyncio.sleep(5)  # let bot start up first
    log.info("Risk poller started (interval=%ss, threshold=70)", POLL_INTERVAL)

    url = f"{BACKEND_URL}/api/v1/risk/latest"

    while True:
        try:
            if _alert_chat_ids:
                async with aiohttp.ClientSession() as session:
                    async with session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as resp:
                        if resp.status == 200:
                            risk = await resp.json()
                            event_id = risk.get("event_id")
                            skor = risk.get("skor_risiko", 0)

                            if event_id and skor >= 70 and event_id not in _alerted_events:
                                _alerted_events.add(event_id)
                                await send_alert(app, risk)
        except Exception:
            log.debug("Risk poll failed (backend probably not running yet)")

        await asyncio.sleep(POLL_INTERVAL)


# ── Entrypoint ───────────────────────────────────────────────────────────

def main():
    app = Application.builder().token(TOKEN).build()

    app.add_handler(CommandHandler("start", cmd_start))
    app.add_handler(CommandHandler("status", cmd_status))
    app.add_handler(CallbackQueryHandler(handle_callback))

    # Register background poller via post_init so it has access to the running app
    async def post_init(application: Application):
        application.create_task(risk_poller(application))

    app.post_init = post_init

    log.info("Bot starting with polling...")
    app.run_polling(drop_pending_updates=True)


if __name__ == "__main__":
    main()
