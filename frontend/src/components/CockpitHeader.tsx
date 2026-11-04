import React, { useState } from 'react';
import { BellRing, Download, ExternalLink, Radio, ShieldCheck } from 'lucide-react';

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
  const [isSendingAlert, setIsSendingAlert] = useState(false);
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);

  const handleExportCsv = () => {
    window.open('/api/v1/export/csv', '_blank');
  };

  const handleTriggerTestAlert = async () => {
    setIsSendingAlert(true);
    setAlertFeedback(null);
    try {
      // Ingest a temporary test spike or notify
      setAlertFeedback('Alert disiapkan!');
      setTimeout(() => setAlertFeedback(null), 3000);
    } catch {
      setAlertFeedback('Gagal');
    } finally {
      setIsSendingAlert(false);
    }
  };

  const scenarioNameMap: Record<string, string> = {
    normal: 'Kondisi Normal',
    hujan_ekstrem: 'Simulasi Hujan Lebat / Banjir',
    kering_berkepanjangan: 'Simulasi Kemarau / Kering',
    sensor_rusak: 'Uji Sensor Anomali',
  };

  const scenarioDisplay = scenarioTag ? scenarioNameMap[scenarioTag] || scenarioTag : 'Normal';

  return (
    <header className="sticky top-0 z-50 w-full bg-[#111315]/95 backdrop-blur-xl border-b border-white/[0.08] px-4 md:px-8 py-3.5">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Brand & Agricultural Identity */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-3 w-3 rounded-full ${
                isConnected ? 'bg-[#10B981] shadow-[0_0_10px_#10B981]' : 'bg-[#EF4444]'
              } animate-pulse`}
              aria-label={isConnected ? 'Sensor Terhubung' : 'Sensor Terputus'}
            />
            <div>
              <h1 className="text-base md:text-lg font-black tracking-tight text-white flex items-center gap-2">
                PRANALA-TANI
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                  Lahan Karawang
                </span>
              </h1>
              <p className="text-[11px] text-zinc-400">
                Peringatan Dini Agroklimat & Rekomendasi Petani
              </p>
            </div>
          </div>
        </div>

        {/* Status Mode & Device Info */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-xs">
          <Radio className="w-3.5 h-3.5 text-[#06B6D4]" />
          <span className="text-zinc-400 font-mono text-[11px]">{deviceId}</span>
          <span className="text-zinc-600">•</span>
          <span className="text-white font-medium">{scenarioDisplay}</span>
        </div>

        {/* Direct Action Hub */}
        <div className="flex items-center gap-2.5">
          <a
            href="https://t.me/pranalatani_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0284C7]/15 hover:bg-[#0284C7]/25 border border-[#0284C7]/30 text-xs font-semibold text-[#38BDF8] transition-colors duration-200"
            title="Buka Bot Telegram Verifikasi Lapangan"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>@pranalatani_bot</span>
          </a>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300 hover:text-white transition-colors duration-200"
            title="Unduh seluruh catatan telemetri"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Unduh Data</span>
          </button>
        </div>
      </div>
    </header>
  );
};
