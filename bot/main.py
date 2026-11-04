"""PRANALA-TANI Telegram Bot — receives risk alerts, dispatches to farmers/PPL, collects validation."""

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

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
if not TOKEN:
    sys.exit("TELEGRAM_BOT_TOKEN not set in .env")

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")
POLL_INTERVAL = 5  # seconds between risk polling

logging.basicConfig(
    format="%(asctime)s [%(name)s] %(levelname)s: %(message)s",
    level=logging.INFO,
)
log = logging.getLogger("pranala-bot")

_alert_chat_ids: set[int] = set()
_alerted_events: set[str] = set()

STATUS_EMOJI = {
    "NORMAL": "🟢",
    "WASPADA": "🟡",
    "SIAGA": "🟠",
    "AWAS": "🔴",
}


# ── Alert Formatter (Ramah Petani & PPL Lapangan) ─────────────────────────

def format_alert(risk: dict) -> str:
    status = risk.get("status_level", "NORMAL")
    emoji = STATUS_EMOJI.get(status, "⚪")
    skor = risk.get("skor_risiko", 0)
    device = risk.get("device_id", "node-sawah-01")
    ts = risk.get("ts", "")

    # Human-readable status translation
    status_label = {
        "NORMAL": "AMAN (Kondisi Sawah Normal)",
        "WASPADA": "WASPADA (Anomali Cuaca/Air Mulai Naik)",
        "SIAGA": "SIAGA BANJIR (Ambang Kritis Terlampaui)",
        "AWAS": "AWAS BAHAYA (Segera Ambil Tindakan!)",
    }.get(status, status)

    lines = [
        f"🚨 *PERINGATAN DINI PRANALA-TANI*",
        f"Status: {emoji} *{status_label}*",
        f"Skor Ancaman: *{skor}/100*",
        f"Lokasi Node: `{device}`",
        f"Waktu Deteksi: {ts[:19].replace('T', ' ')} UTC",
        "",
        "📋 *Hasil Analisis Lapangan (XAI):*",
    ]

    penjelasan = risk.get("penjelasan", [])
    if penjelasan:
        for f in penjelasan:
            cat_emoji = {"aman": "🟢", "waspada": "🟡", "kritis": "🔴"}.get(f.get("kategori", ""), "⚪")
            nama_faktor = f.get("faktor", "").replace("_", " ").title()
            nilai = f.get("nilai_terukur", 0)
            satuan = f.get("satuan", "")
            ambang = f.get("ambang_batas", 0)
            lines.append(f"• {cat_emoji} *{nama_faktor}*: {nilai} {satuan} (Batas normal: {ambang} {satuan})")
            if f.get("deskripsi"):
                lines.append(f"   _{f['deskripsi']}_")
        lines.append("")

    rekom = risk.get("rekomendasi_tindakan", "")
    if rekom:
        lines.append(f"👨‍🌾 *Rekomendasi Tindakan Segera Petani:*")
        lines.append(f"{rekom}")
        lines.append("")

    lines.append("Silakan verifikasi kondisi nyata di sawah menggunakan tombol di bawah ini:")
    lines.append("⚠️ _DATA SIMULASI RISET DEC 2026_")
    return "\n".join(lines)


def alert_keyboard(event_id: str) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup([
        [
            InlineKeyboardButton("✅ Validasi (Sesuai Lapangan)", callback_data=f"validate:{event_id}"),
            InlineKeyboardButton("❌ Abaikan (False Alarm)", callback_data=f"dismiss:{event_id}"),
        ]
    ])


# ── Send alert to all registered chats ──────────────────────────────────

async def send_alert(app: Application, risk: dict):
    event_id = risk.get("event_id", "unknown")
    text = format_alert(risk)
    keyboard = alert_keyboard(event_id)

    # Sync subscribers from backend first
    await _sync_subscribers()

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


async def _sync_subscribers():
    """Fetch all registered chat IDs from backend database."""
    url = f"{BACKEND_URL}/api/v1/telegram/subscribers"
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=3)) as resp:
                if resp.status == 200:
                    subs = await resp.json()
                    for s in subs:
                        cid = s.get("chat_id")
                        if cid:
                            _alert_chat_ids.add(int(cid))
    except Exception:
        pass


# ── Command Handlers ────────────────────────────────────────────────────

async def cmd_start(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    chat = update.effective_chat
    chat_id = chat.id
    _alert_chat_ids.add(chat_id)
    log.info("Chat %s registered for alerts", chat_id)

    # Persist subscriber to SQLite via backend
    try:
        async with aiohttp.ClientSession() as session:
            await session.post(
                f"{BACKEND_URL}/api/v1/telegram/subscribe",
                json={
                    "chat_id": chat_id,
                    "username": chat.username or "",
                    "first_name": chat.first_name or "",
                },
                timeout=aiohttp.ClientTimeout(total=4),
            )
    except Exception as e:
        log.warning("Could not persist subscriber: %s", e)

    welcome_text = (
        "🌾 *Selamat Datang di Bot PRANALA-TANI!*\n"
        "*(Platform Peringatan Dini Agroklimat Lokal & Explainable AI)*\n\n"
        "Halo " + (chat.first_name or "Petugas / Petani") + "! Akun Anda kini *resmi terdaftar* "
        "sebagai verifikator lapangan (*Human-in-the-Loop*).\n\n"
        "📢 *Kapan Pesan Peringatan Akan Masuk?*\n"
        "1. *Otomatis*: Saat sensor sawah mendeteksi risiko cuaca ekstrem (Status *SIAGA* atau *AWAS*, skor ≥ 60).\n"
        "2. *Pilihan Aksi*: Setiap peringatan dilengkapi tombol *[✅ Validasi]* dan *[❌ Abaikan]* "
        "yang jika ditekan langsung menyinkronkan status ke Dashboard Web secara real-time!\n\n"
        "🛠 *Perintah yang Dapat Digunakan:*\n"
        "• `/status` — Cek kondisi sawah & evaluasi risiko terkini\n"
        "• `/test_alert` — Uji coba kirim pesan peringatan interaktif sekarang juga\n"
        "• `/help` — Panduan penggunaan sistem\n\n"
        "⚠️ _Catatan: Sistem ini berjalan dalam mode riset DEC 2026._"
    )

    await update.message.reply_text(welcome_text, parse_mode="Markdown")


async def cmd_help(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    help_text = (
        "📖 *Panduan Bot Peringatan Dini PRANALA-TANI*\n\n"
        "Sistem ini dirancang untuk mendampingi petani dan PPL:\n"
        "1. *Sensor Lapangan*: Memantau curah hujan, muka air saluran, dan kelembapan tanah.\n"
        "2. *Fusi Data Cuaca*: Menggabungkan prakiraan Open-Meteo, BMKG, dan Yr.no.\n"
        "3. *Explainable AI*: Menjelaskan *mengapa* kondisi berbahaya, bukan sekadar angka alarm.\n"
        "4. *Verifikasi Dua-Arah*: Tekan tombol ✅ Validasi jika air sawah memang meluap, atau ❌ Abaikan jika aman.\n\n"
        "Ketik `/status` untuk ringkasan real-time atau `/test_alert` untuk simulasi alert."
    )
    await update.message.reply_text(help_text, parse_mode="Markdown")


async def cmd_status(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    url = f"{BACKEND_URL}/api/v1/risk/latest"
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as resp:
                if resp.status != 200:
                    await update.message.reply_text(
                        "⚠️ Backend tidak merespons (HTTP " + str(resp.status) + "). Pastikan backend sedang berjalan."
                    )
                    return
                data = await resp.json()
                if isinstance(data, list):
                    risk = data[0] if data else {}
                elif isinstance(data, dict):
                    risk = data
                else:
                    risk = {}

                if not risk:
                    await update.message.reply_text("ℹ️ Belum ada data evaluasi risiko di sistem.")
                    return
    except Exception:
        log.exception("Failed to fetch /risk/latest")
        await update.message.reply_text(
            "⚠️ Gagal menghubungi backend di " + BACKEND_URL
        )
        return

    text = format_alert(risk)
    event_id = risk.get("event_id", "unknown")
    await update.message.reply_text(
        text,
        parse_mode="Markdown",
        reply_markup=alert_keyboard(event_id),
    )


async def cmd_test_alert(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    """Allows user to test the interactive alert button immediately."""
    chat_id = update.effective_chat.id
    _alert_chat_ids.add(chat_id)

    # Fetch latest or construct a test alert
    url = f"{BACKEND_URL}/api/v1/risk/latest"
    risk = None
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=4)) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    if isinstance(data, list) and data:
                        risk = data[0]
    except Exception:
        pass

    if not risk:
        risk = {
            "event_id": f"evt-test-{datetime.now(timezone.utc).strftime('%H%M%S')}",
            "device_id": "node-sawah-01",
            "ts": datetime.now(timezone.utc).isoformat(),
            "status_level": "SIAGA",
            "skor_risiko": 78,
            "penjelasan": [
                {
                    "faktor": "akumulasi_hujan_3_jam",
                    "nilai_terukur": 48.5,
                    "ambang_batas": 30.0,
                    "satuan": "mm",
                    "kontribusi_skor": 35,
                    "kategori": "kritis",
                    "deskripsi": "Hujan lebat melampaui kapasitas drainase sawah.",
                },
                {
                    "faktor": "laju_kenaikan_air",
                    "nilai_terukur": 7.2,
                    "ambang_batas": 5.0,
                    "satuan": "cm/jam",
                    "kontribusi_skor": 25,
                    "kategori": "kritis",
                    "deskripsi": "Air saluran tersier naik 7.2 cm dalam 1 jam.",
                },
            ],
            "rekomendasi_tindakan": "• Buka pintu pelimpas saluran pembuang tersier blok timur.\n• Tunda jadwal pemupukan urea agar tidak terhanyut genangan air.",
        }

    text = "🧪 *[SIMULASI UJI COBA ALERT]*\n\n" + format_alert(risk)
    event_id = risk.get("event_id", "evt-test-01")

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
        "note": "Verifikasi via Telegram Bot",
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
        confirmation = f"✅ TERVERIFIKASI oleh @{username} (Tercatat di Web Cockpit!)"
    else:
        confirmation = f"❌ DIABAIKAN / FALSE ALARM oleh @{username}"

    try:
        original_text = query.message.text or ""
        await query.edit_message_text(
            text=original_text + f"\n\n─────────────────\n{confirmation}",
            parse_mode=None,
        )
    except Exception:
        log.exception("Failed to edit callback message")

    await query.answer(confirmation)


# ── Background Risk Poller ───────────────────────────────────────────────

async def risk_poller(app: Application):
    """Polls backend for high-risk events and dispatches alerts for new ones."""
    await asyncio.sleep(3)
    log.info("Risk poller started (interval=%ss, alert_threshold=60)", POLL_INTERVAL)

    url = f"{BACKEND_URL}/api/v1/risk/latest"

    while True:
        try:
            await _sync_subscribers()
            if _alert_chat_ids:
                async with aiohttp.ClientSession() as session:
                    async with session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as resp:
                        if resp.status == 200:
                            data = await resp.json()
                            if isinstance(data, list) and data:
                                risk = data[0]
                                event_id = risk.get("event_id")
                                skor = risk.get("skor_risiko", 0)
                                status_level = risk.get("status_level", "NORMAL")

                                # Alert on SIAGA (skor >= 60) or AWAS (skor >= 85)
                                if event_id and (skor >= 60 or status_level in ("SIAGA", "AWAS")) and event_id not in _alerted_events:
                                    _alerted_events.add(event_id)
                                    await send_alert(app, risk)
        except Exception:
            log.debug("Risk poll pass error")

        await asyncio.sleep(POLL_INTERVAL)


# ── Entrypoint ───────────────────────────────────────────────────────────

def main():
    app = Application.builder().token(TOKEN).build()

    app.add_handler(CommandHandler("start", cmd_start))
    app.add_handler(CommandHandler("help", cmd_help))
    app.add_handler(CommandHandler("status", cmd_status))
    app.add_handler(CommandHandler("test_alert", cmd_test_alert))
    app.add_handler(CallbackQueryHandler(handle_callback))

    async def post_init(application: Application):
        application.create_task(risk_poller(application))

    app.post_init = post_init

    log.info("PRANALA-TANI Telegram Bot starting with polling...")
    app.run_polling(drop_pending_updates=True)


if __name__ == "__main__":
    main()
