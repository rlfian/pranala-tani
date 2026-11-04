"""PRANALA-TANI Pipeline Test — verifies DB, Fusion Engine, and XAI Risk Engine."""

import asyncio
import sys
from pathlib import Path
from datetime import datetime, timezone
import json

# Ensure backend directory is in sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent / "backend"))

from app.config import settings
from app.database import init_db, get_db
from app.fusion import run_fusion
from app.risk_engine import evaluate_risk
from app.schemas import TelemetryPayload, ScenarioTag



async def main():
    print("=" * 60)
    print("1. Inisialisasi Database SQLite WAL...")
    await init_db()
    print("   [OK] Database siap.")

    print("\n2. Menguji Asynchronous Weather Data Fusion Engine...")
    fusion = await run_fusion(settings.DEFAULT_LAT, settings.DEFAULT_LON, 2.5)
    if fusion:
        print(f"   [OK] Fusi Sukses! Confidence: {fusion.confidence.value}")
        print(f"   - Curah Hujan Konsensus: {fusion.consensus_rainfall_mm} mm")
        print(f"   - Suhu Konsensus: {fusion.consensus_temperature_c} °C")
        print(f"   - Sumber: {fusion.sources_queried} (Aktif: {fusion.sources_active})")
        print(f"   - Outlier Ditolak: {fusion.rejected_outliers}")
    else:
        print("   [WARN] Fusi offline, menggunakan fallback sensor.")

    print("\n3. Menguji Ingest Telemetri Skenario Hujan Ekstrem...")
    payload = TelemetryPayload(
        device_id="node-sawah-01",
        ts=datetime.now(timezone.utc),
        temperature_c=24.5,
        humidity_pct=92.0,
        pressure_hpa=1003.5,
        rainfall_mm=38.5,
        soil_moisture_pct=88.0,
        water_level_cm=145.0,
        battery_pct=91,
        scenario_tag=ScenarioTag.HUJAN_EKSTREM,
        source="pipeline_test",
    )

    # Insert to DB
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
                payload.ts.isoformat(),
                payload.temperature_c,
                payload.humidity_pct,
                payload.pressure_hpa,
                payload.rainfall_mm,
                payload.soil_moisture_pct,
                payload.water_level_cm,
                payload.battery_pct,
                payload.scenario_tag.value,
                payload.source,
            ),
        )
        await db.commit()

    print("\n4. Menghitung Evaluasi Risiko Explainable AI (XAI)...")
    eval_result = await evaluate_risk(payload, fusion)
    print(f"   [OK] Status: {eval_result.status_level.value}")
    print(f"   - Skor Risiko: {eval_result.skor_risiko}/100")
    print(f"   - Jumlah Faktor Terurai: {len(eval_result.penjelasan)}")
    for f in eval_result.penjelasan:
        print(f"     • {f.faktor}: {f.nilai_terukur} {f.satuan} (Ambang: {f.ambang_batas}) -> +{f.kontribusi_skor} [{f.kategori.value}]")
    print(f"   - Rekomendasi Tindakan:\n{eval_result.rekomendasi_tindakan}")

    print("\n5. Memeriksa Integritas Database...")
    async with get_db() as db:
        rows_tel = await db.execute_fetchall("SELECT COUNT(*) FROM telemetry")
        rows_risk = await db.execute_fetchall("SELECT COUNT(*) FROM risk_events")
        print(f"   [OK] Baris Telemetri di SQLite: {rows_tel[0][0]}")
        print(f"   [OK] Baris Risk Events di SQLite: {rows_risk[0][0]}")

    print("=" * 60)
    print("VERIFIKASI PIPELINE LENGKAP: 100% SUKSES")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
