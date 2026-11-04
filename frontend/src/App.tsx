import React, { useState } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { CockpitHeader } from './components/CockpitHeader';
import { TelemetryGauges } from './components/TelemetryGauges';
import { RiskHeroCard } from './components/RiskHeroCard';
import { ValidationCard } from './components/ValidationCard';
import { XaiBreakdown } from './components/XaiBreakdown';
import { FusionMatrix } from './components/FusionMatrix';
import { TelemetryChart } from './components/TelemetryChart';
import { CloudRain, Sun, ShieldAlert, CheckCircle, Info } from 'lucide-react';

export const App: React.FC = () => {
  const {
    isConnected,
    telemetryHistory,
    latestRisk,
    latestFusion,
    latestTelemetry,
  } = useWebSocket();

  const [activeScenario, setActiveScenario] = useState<string>('hujan_ekstrem');

  return (
    <div className="min-h-screen bg-[#090A0B] text-white flex flex-col antialiased">
      {/* Sticky Cockpit Header */}
      <CockpitHeader
        isConnected={isConnected}
        deviceId={latestTelemetry?.device_id || 'node-sawah-01'}
        scenarioTag={latestTelemetry?.scenario_tag || activeScenario}
      />

      {/* Main Agro Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        {/* Farmer Welcome Notice & Quick Guide */}
        <div className="p-4 rounded-2xl bg-[#111315] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-300">
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>
              Pantauan otomatis sawah blok Karawang berbasis IoT & prakiraan fusi cuaca terverifikasi.
            </span>
          </div>
          <div className="text-zinc-500 font-mono text-[11px]">
            Mode Riset Biaya Rp0 • Software-First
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

          {/* Row 3: Real-Time Telemetry Trend Waveform */}
          <TelemetryChart data={telemetryHistory} />
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-white/[0.06] bg-[#111315] py-6 px-4 md:px-8 text-xs text-zinc-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <span className="font-bold text-white">PRANALA-TANI</span> © 2026 — Karya Rio Alfian (Finalis DEC National Essay Competition)
          </div>
          <div className="text-zinc-500 font-mono text-[11px]">
            AIoT Agroklimat • Fusi Cuaca BMKG/Open-Meteo/Yr.no • Telegram Human-in-the-Loop
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
