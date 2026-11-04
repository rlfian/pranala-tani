import React from 'react';
import { Download, Radio, ShieldAlert } from 'lucide-react';

interface CockpitHeaderProps {
  isConnected: boolean;
  deviceId?: string;
  scenarioTag?: string | null;
}

export const CockpitHeader: React.FC<CockpitHeaderProps> = ({
  isConnected,
  deviceId = 'node-sawah-01',
  scenarioTag,
}) => {
  const handleExportCsv = () => {
    window.open('/api/v1/export/csv', '_blank');
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#0A0A0A]/90 backdrop-blur-xl border-b border-white/5 px-4 md:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
      {/* Brand & Telemetry Indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isConnected ? 'bg-[#39D353] shadow-[0_0_8px_#39D353]' : 'bg-[#EF4444]'
            } animate-pulse`}
          />
          <h1 className="font-mono text-xs md:text-sm font-bold uppercase tracking-[0.25em] text-white">
            PRANALA-TANI <span className="text-[#00F5FF]">// COCKPIT</span>
          </h1>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/5 text-[10px] font-mono text-zinc-400">
          <Radio className="w-3 h-3 text-[#00F5FF]" />
          <span>{deviceId}</span>
          {scenarioTag && (
            <span className="text-zinc-500 font-semibold uppercase">
              • {scenarioTag.replace('_', ' ')}
            </span>
          )}
        </div>
      </div>

      {/* Hallmark Rule 8: Mandatory Simulation Watermark */}
      <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-[#F59E0B] text-xs font-mono tracking-wider font-semibold">
        <ShieldAlert className="w-3.5 h-3.5" />
        <span>DATA SIMULASI — RISET DEC 2026</span>
      </div>

      {/* System Actions & Live Telemetry Ping */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleExportCsv}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-zinc-300 hover:text-white transition-colors duration-200"
          title="Ekspor Seluruh Data Telemetri ke CSV"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden md:inline">EKSPOR CSV</span>
        </button>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black border border-white/5 text-xs font-mono">
          <span className="text-zinc-500">WS:</span>
          <span className={isConnected ? 'text-[#39D353] font-bold' : 'text-[#EF4444] font-bold'}>
            {isConnected ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>
      </div>
    </header>
  );
};
