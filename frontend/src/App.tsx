import React from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { CockpitHeader } from './components/CockpitHeader';
import { TelemetryGauges } from './components/TelemetryGauges';
import { RiskHeroCard } from './components/RiskHeroCard';
import { ValidationCard } from './components/ValidationCard';
import { XaiBreakdown } from './components/XaiBreakdown';
import { FusionMatrix } from './components/FusionMatrix';
import { TelemetryChart } from './components/TelemetryChart';

export const App: React.FC = () => {
  const {
    isConnected,
    telemetryHistory,
    latestRisk,
    latestFusion,
    latestTelemetry,
  } = useWebSocket();

  return (
    <div className="min-h-screen bg-black text-white flex flex-col antialiased">
      {/* Sticky Cockpit Header */}
      <CockpitHeader
        isConnected={isConnected}
        deviceId={latestTelemetry?.device_id || 'node-sawah-01'}
        scenarioTag={latestTelemetry?.scenario_tag}
      />

      {/* Main Bento Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        {/* Metric Gauges Summary */}
        <section aria-label="Ringkasan Sensor Agroklimat">
          <TelemetryGauges telemetry={latestTelemetry} />
        </section>

        {/* Master Bento Grid Matrix */}
        <section
          aria-label="Matriks Bento Analitik dan Verifikasi"
          className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6"
        >
          {/* Row 1: Hero Risk & HITL Telegram Validation */}
          <RiskHeroCard risk={latestRisk} />
          <ValidationCard
            validation={latestRisk?.human_validation}
            eventId={latestRisk?.event_id}
          />

          {/* Row 2: Explainable AI Breakdown & Multi-Source Weather Fusion */}
          <XaiBreakdown factors={latestRisk?.penjelasan || []} />
          <FusionMatrix fusion={latestFusion} />

          {/* Row 3: Full-Width Real-Time Telemetry Stream Waveform */}
          <TelemetryChart data={telemetryHistory} />
        </section>
      </main>

      {/* Cockpit Footer */}
      <footer className="border-t border-white/5 bg-[#0A0A0A] py-6 px-4 md:px-8 text-center text-xs font-mono text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            PRANALA-TANI © 2026 — Finalis DEC National Essay Competition (Karya Rio Alfian)
          </div>
          <div className="text-zinc-600">
            Arsitektur IoT Agroklimat Rp0 • Multi-Source Weather Data Fusion • Explainable AI
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
