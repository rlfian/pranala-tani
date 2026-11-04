# ROADMAP.md — PRANALA-TANI Phase Execution Plan

> **Model:** Get Shit Done (GSD) + MUSA Architecture  
> **Status:** ACTIVE  
> **Milestone:** MVP v0.3 (Rp0 Software-First, Data Fusion & Dark Cyber-Bento)

---

## Phases Overview

| Fase | Nama Fase | Fokus Utama | Target Deliverable |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Core Foundation & Real-Time Ingress** | FastAPI + SQLite WAL + Retention + Simulator + Initial Cyber-Bento | Demo skenario hujan memicu grafik real-time via WebSocket |
| **Phase 2** | **MQTT Ingress & HITL Telegram Bot** | Mosquitto Broker + Telegram 2-Way Bot + Human Validation Sync | Tombol validasi di Telegram langsung mengubah state di dashboard |
| **Phase 3** | **Weather Data Fusion & Baseline ML** | Asynchronous Fetch + Trimmed Mean + Outlier Filter + ML Scikit-Learn | Fusi 3 API cuaca dengan toleransi anomali + komparasi XAI vs Tree |
| **Phase 4** | **Polish, Sloplint Audit & Showcase Asset** | Hallmark Sloplint + Watermark + CSV Export + 1-Click Docker Setup | Docker compose clean run & portfolio showcase deck/brief |

---

## Detailed Task Breakdown

### Phase 1: Core Foundation & Real-Time Ingress
- [ ] Task 1.1: Setup repo structure, virtual environment, and root package manifests.
- [ ] Task 1.2: Implement Python Telemetry Simulator (`simulator/main.py`) with 4 distinct operational scenarios (Normal, Hujan Ekstrem, Kering, Sensor Rusak).
- [ ] Task 1.3: Build FastAPI backend (`backend/app/main.py`) with strict Pydantic schemas, SQLite WAL storage, and rolling 3-day data retention task.
- [ ] Task 1.4: Implement Explainable AI (XAI) Rule Engine v1 outputting structured JSON with factor decomposition.
- [ ] Task 1.5: Build WebSocket hub broadcasting real-time telemetry and risk events.
- [ ] Task 1.6: Scaffold React + Vite + TypeScript frontend with Tailwind CSS tokens from `DESIGN.md` (OLED `#000000`, card `#0A0A0A`, monospace tags).
- [ ] Task 1.7: Connect React UI to WebSocket for live zero-refresh updates.

### Phase 2: MQTT Ingress & HITL Telegram Bot
- [ ] Task 2.1: Add Mosquitto MQTT broker configuration and integrate async MQTT client in FastAPI.
- [ ] Task 2.2: Add MQTT publishing capability to simulator.
- [ ] Task 2.3: Implement Telegram Bot using async polling (`aiogram` / `python-telegram-bot`) with zero webhook/public URL requirements.
- [ ] Task 2.4: Build interactive alert dispatcher with inline buttons (`[✅ Validasi]` / `[❌ Abaikan]`) and `/status` command handler.
- [ ] Task 2.5: Wire callback query handler to update SQLite state and broadcast validation events to React dashboard.

### Phase 3: Weather Data Fusion & Baseline ML
- [ ] Task 3.1: Create asynchronous Weather Adapter fetching Open-Meteo, BMKG Terbuka, and Yr.no in parallel with 1.5s timeout.
- [ ] Task 3.2: Implement Trimmed Mean and standard-deviation consensus algorithm to isolate and discard outlier readings.
- [ ] Task 3.3: Store fusion results in SQLite and display multi-source comparison table in the dashboard Bento grid.
- [ ] Task 3.4: Train lightweight Decision Tree / Random Forest baseline classifier (Scikit-Learn) using synthetic telemetry dataset.
- [ ] Task 3.5: Add side-by-side comparison Bento module (Rule-Based XAI vs Tree Classifier output).

### Phase 4: Polish, Sloplint Audit & Showcase Asset
- [ ] Task 4.1: Perform Hallmark Sloplint audit across frontend components (eliminate transitions on width/height, verify `:focus-visible`, check `overflow-x: clip`).
- [ ] Task 4.2: Implement permanent glowing "DATA SIMULASI" watermark on the cockpit header.
- [ ] Task 4.3: Implement telemetry CSV exporter endpoint.
- [ ] Task 4.4: Finalize `docker-compose.yml` for unified one-command startup (`docker compose up --build`).
- [ ] Task 4.5: Document setup guide in `README.md` and draft 3-minute pitch/demo script for DEC 2026.
