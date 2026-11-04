# SPEC.md — PRANALA-TANI Master Specification (Data Fusion & XAI Edition)

> **Status:** FINALIZED  
> **Target:** MVP Software-First (Biaya Rp0)  
> **Konsep Dasar:** Jaringan Peringatan Dini Agroklimat Lokal Berbasis IoT LoRaWAN, Multi-Source Weather Data Fusion, Explainable AI (XAI), dan Human-in-the-Loop Verifikasi.  
> **Owner:** Rio Alfian (Finalis DEC National Essay Competition 2026)

---

## 1. Problem Statement & Scope

Prakiraan cuaca makro sering mengalami kegagalan lokal dan *black-box* AI membuat petani serta Petugas Penyuluh Lapangan (PPL) enggan mempercayai sistem peringatan dini.
PRANALA-TANI membuktikan sebuah arsitektur software-first berbiaya Rp0 yang memadukan:
1. **Sensor Agroklimat Virtual (Simulator 4 Skenario)**: Mengirimkan telemetri curah hujan, kelembapan tanah, tinggi muka air, suhu, kelembaban, tekanan udara, dan status baterai.
2. **Asynchronous Weather Data Fusion Engine**: Mengambil data secara paralel dari minimal 2–3 penyedia API cuaca gratis (Open-Meteo, BMKG Terbuka, Yr.no / MET Norway) dengan timeout ketat (1.5 detik), lalu mengeliminasi outlier menggunakan konsensus statistik (*Trimmed Mean / Weighted Average*).
3. **Explainable AI (XAI) Risk Engine**: Mengeluarkan penilaian risiko terstruktur dalam bentuk JSON yang menjabarkan kontribusi setiap faktor lingkungan (ambang batas terlewati, laju kenaikan air, saturasi tanah).
4. **Human-in-the-Loop Telegram Two-Way Bot**: Mengirimkan alert darurat ke HP penyuluh/PPL dengan tombol inline interaktif (`[✅ Validasi]` / `[❌ Abaikan]`), yang memperbarui status sistem secara instan.
5. **Real-time Dark Cyber-Bento Dashboard**: Antarmuka React + TypeScript dengan arsitektur Bento Grid asimetris sesuai spesifikasi `DESIGN.md` (OLED `#000000`, card `#0A0A0A`, hairline border `white/5`, monospace telemetry).

---

## 2. Functional Requirements (FR)

| ID | Modul | Deskripsi Kebutuhan |
| :--- | :--- | :--- |
| **FR-01** | Simulator | Menyediakan generator data telemetri Python dengan 4 skenario: Normal, Hujan Ekstrem, Kering Berkepanjangan, dan Sensor Rusak/Anomali. |
| **FR-02** | Ingestion | Backend FastAPI menerima data melalui HTTP POST (`/api/v1/telemetry`) dan subscriber MQTT (`pranala/telemetry/#`). |
| **FR-03** | Data Fusion | Modul asinkron mengumpulkan data cuaca publik dari 3 sumber gratis dalam waktu $< 1.5$ detik, menjalankan algoritma Trimmed Mean, dan mengeliminasi outlier sebelum disimpan ke SQLite. |
| **FR-04** | Storage & Retention | SQLite WAL time-series menyimpan data telemetri, log fusi, evaluasi risiko, dan histori validasi. Background cleaner menghapus atau mengagregasi data $> 3$ hari agar database lokal tetap ramping. |
| **FR-05** | XAI Risk Engine | Mesin aturan multi-faktor menghitung skor risiko (0–100) dan mengurai kontribusi per faktor (faktor, nilai, ambang batas, kategori bahaya, deskripsi, bobot skor). |
| **FR-06** | Real-Time Sync | Komunikasi backend ke frontend menggunakan WebSockets (`/ws/cockpit`) untuk menyalurkan event instan tanpa refresh browser. |
| **FR-07** | HITL Telegram | Bot Telegram mendengarkan perintah `/status` dan memancarkan pesan peringatan otomatis jika skor risiko $\ge 70$. Tombol inline menyalurkan verifikasi manusia kembali ke database dan dashboard. |
| **FR-08** | Cyber-Bento UI | Dashboard mengimplementasikan 100% token `DESIGN.md` (OLED Black, Bento Grid, Monospace tags, spring physics, dan watermark "DATA SIMULASI"). |

---

## 3. Data Contracts

### 3.1 Telemetri Sensor (Ingress)
```json
{
  "device_id": "node-sawah-01",
  "ts": "2026-11-04T07:00:00Z",
  "temperature_c": 27.8,
  "humidity_pct": 82.0,
  "pressure_hpa": 1008.9,
  "rainfall_mm": 12.4,
  "soil_moisture_pct": 74.0,
  "water_level_cm": 110.2,
  "battery_pct": 94,
  "scenario_tag": "hujan_ekstrem",
  "source": "simulator"
}
```

### 3.2 XAI Risk Evaluation (Egress ke UI & Telegram)
```json
{
  "event_id": "evt-20261104-001",
  "device_id": "node-sawah-01",
  "ts": "2026-11-04T07:00:02Z",
  "status_level": "SIAGA",
  "skor_risiko": 76,
  "penjelasan": [
    {
      "faktor": "akumulasi_hujan_3_jam",
      "nilai_terukur": 38.5,
      "ambang_batas": 30.0,
      "satuan": "mm",
      "kontribusi_skor": 35,
      "kategori": "kritis",
      "deskripsi": "Curah hujan 3 jam terakhir telah melebihi daya resap tanah."
    },
    {
      "faktor": "laju_air",
      "nilai_terukur": 6.8,
      "ambang_batas": 5.0,
      "satuan": "cm/jam",
      "kontribusi_skor": 25,
      "kategori": "waspada",
      "deskripsi": "Ketinggian air saluran tersier naik drastis 6.8 cm dalam 1 jam."
    }
  ],
  "fusion_metadata": {
    "consensus_rainfall_mm": 13.0,
    "sources_queried": ["open-meteo", "bmkg", "yr.no"],
    "confidence": "HIGH"
  },
  "rekomendasi_tindakan": "Segera buka pintu pembuang saluran tersier blok timur.",
  "human_validation": {
    "status": "PENDING",
    "verified_by": null,
    "verified_at": null
  }
}
```

---

## 4. Non-Functional Requirements & Security Bounds
- **Zero Cost**: Tidak menggunakan API cuaca berbayar, server cloud berbayar, atau dependensi hardware fisik.
- **Defensive Ingress**: Skema Pydantic memvalidasi rentang input (suhu $-10$ s/d $60^\circ\text{C}$, kelembapan $0$ s/d $100\%$, dsb.) untuk mencegah data kotor.
- **Hallmark Floor & Anti-Slop**: Tidak ada gradien AI murahan, tidak ada `transition: all`, container aman `overflow-x: clip`, rasio kontras WCAG AA, dan salinan teks humanis.
