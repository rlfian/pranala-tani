# PRANALA-TANI

> **Platform Rantai Analitik Agroklimat Lokal dan Peringatan Dini Terverifikasi**  
> *Finalis DEC National Essay Competition 2026 — Karya Rio Alfian*

PRANALA-TANI adalah arsitektur *software-first* berbasis IoT virtual, fusi data cuaca multi-sumber, Explainable AI (XAI), dan verifikasi *Human-in-the-Loop* via Telegram dengan antarmuka real-time Dark Cyber-Bento.

---

## 🌟 Fitur Utama (MVP v0.3 Rp0)

1. **Virtual IoT Telemetry Simulator**: 4 skenario agroklimat (Normal, Hujan Ekstrem, Kering Berkepanjangan, dan Sensor Rusak/Anomali).
2. **Asynchronous Weather Data Fusion Engine**: Pengambilan data cuaca publik paralel dari Open-Meteo, BMKG Terbuka, dan Yr.no dengan algoritma konsensus statistik (*Trimmed Mean*) untuk mengeliminasi anomali/pencilan.
3. **Explainable AI (XAI) Risk Engine**: Penguraian faktor penyebab risiko dalam JSON terstruktur untuk transparansi keputusan di hadapan petani dan penyuluh.
4. **Human-in-the-Loop Verification**: Bot Telegram dua-arah dengan tombol inline (`[✅ Validasi]` / `[❌ Abaikan]`) untuk memvalidasi peringatan dini langsung dari HP.
5. **Real-time Dark Cyber-Bento Cockpit**: Dashboard React + TypeScript bertenaga WebSockets dengan tema Linear-style OLED Black (`#000000`).

---

## 🏗️ Struktur Repositori

```
pranala-tani/
├── .gsd/
│   ├── SPEC.md               # Spesifikasi lengkap kebutuhan sistem
│   └── ROADMAP.md            # Rencana kerja & tahapan 4 sprint
├── DESIGN.md                 # Design System Dark Cyber-Bento
├── backend/                  # FastAPI Backend + SQLite WAL + XAI Engine
├── frontend/                 # React + TypeScript + Tailwind Bento Cockpit
├── simulator/                # Simulator Telemetri IoT 4 Skenario
├── bot/                      # Bot Telegram Human-in-the-Loop
└── docker-compose.yml        # Orkestrasi 1-klik lokal
```

---

## 🚀 Panduan Memulai

Detail implementasi dan tahapan eksekusi dapat dipelajari pada dokumen `.gsd/ROADMAP.md` dan `DESIGN.md`.
