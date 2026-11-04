import React, { useState } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { CockpitHeader } from './components/CockpitHeader';
import { TelemetryGauges } from './components/TelemetryGauges';
import { RiskHeroCard } from './components/RiskHeroCard';
import { ValidationCard } from './components/ValidationCard';
import { XaiBreakdown } from './components/XaiBreakdown';
import { FusionMatrix } from './components/FusionMatrix';
import { TelemetryChart } from './components/TelemetryChart';
import { IndonesiaMap, RegionData } from './components/IndonesiaMap';
import { DatasetInspector } from './components/DatasetInspector';
import { Info, MapPin } from 'lucide-react';

export const App: React.FC = () => {
  const {
    isConnected,
    telemetryHistory,
    latestRisk,
    latestFusion,
    latestTelemetry,
  } = useWebSocket();

  const [selectedRegion, setSelectedRegion] = useState<RegionData>({
    id: 'jabar-karawang',
    name: 'Karawang (Pantura)',
    province: 'Jawa Barat',
    island: 'Jawa',
    lat: -6.3050,
    lon: 107.3072,
    area_ha: 97000,
    main_crop: 'Padi Inpari 32 & Ciherang',
    tanggul_capacity_cm: 160,
    x: 28,
    y: 65,
    status: 'SIAGA',
    rainfall_forecast: 38.5,
    temp_forecast: 27.2,
  });

  return (
    <div className="min-h-screen bg-[#090A0B] text-white flex flex-col antialiased">
      {/* Sticky Cockpit Header */}
      <CockpitHeader
        isConnected={isConnected}
        deviceId={latestTelemetry?.device_id || `node-${selectedRegion.id}`}
        scenarioTag={latestTelemetry?.scenario_tag}
      />

      {/* Main Agro Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        {/* Region Banner Notice */}
        <div className="p-4 rounded-2xl bg-[#111315] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-300">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>
              Wilayah Terpilih: <strong>{selectedRegion.name}, {selectedRegion.province}</strong> — Sentra Padi {selectedRegion.main_crop}.
            </span>
          </div>
          <div className="text-zinc-500 font-mono text-[11px]">
            Koordinat: {selectedRegion.lat.toFixed(4)}, {selectedRegion.lon.toFixed(4)}
          </div>
        </div>

        {/* 4 Core Sensor Indicators */}
        <section aria-label="Ringkasan Sensor Fisik Lahan">
          <TelemetryGauges telemetry={latestTelemetry} />
        </section>

        {/* Master Bento Grid Matrix */}
        <section
          aria-label="Papan Peringatan dan Analisis Keputusan"
          className="grid grid-cols-1 lg:grid-cols-4 gap-5 md:gap-6"
        >
          {/* Row 1: Hero Risk & HITL Telegram Field Verification */}
          <RiskHeroCard risk={latestRisk} />
          <ValidationCard
            validation={latestRisk?.human_validation}
            eventId={latestRisk?.event_id}
          />

          {/* Row 2: Explainable Factors (Why) & Multi-Source Weather Fusion */}
          <XaiBreakdown factors={latestRisk?.penjelasan || []} />
          <FusionMatrix fusion={latestFusion} />

          {/* Row 3: PETA INDONESIA INTERAKTIF (Multi-Wilayah Sentra Padi Nasional) */}
          <IndonesiaMap
            selectedRegionId={selectedRegion.id}
            onSelectRegion={(reg) => setSelectedRegion(reg)}
          />

          {/* Row 4: Real-Time Telemetry Trend Waveform */}
          <TelemetryChart data={telemetryHistory} />

          {/* Row 5: DATASET INSPECTOR & EXPORT TABLE */}
          <DatasetInspector
            region={selectedRegion}
            telemetryHistory={telemetryHistory}
          />
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-white/[0.06] bg-[#111315] py-6 px-4 md:px-8 text-xs text-zinc-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <span className="font-bold text-white">PRANALA-TANI</span> © 2026 — Karya Rio Alfian (Finalis DEC National Essay Competition)
          </div>
          <div className="text-zinc-500 font-mono text-[11px]">
            AIoT Agroklimat Nasional • Fusi Cuaca BMKG/Open-Meteo/Yr.no • Telegram Human-in-the-Loop
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
