import React from 'react';
import { BentoCard } from './BentoCard';
import { TelemetryPayload } from '../types';
import { Database, Download, FileSpreadsheet } from 'lucide-react';
import { RegionData } from './IndonesiaMap';

interface DatasetInspectorProps {
  region: RegionData;
  telemetryHistory: TelemetryPayload[];
}

export const DatasetInspector: React.FC<DatasetInspectorProps> = ({
  region,
  telemetryHistory,
}) => {
  const handleExport = () => {
    window.open('/api/v1/export/csv', '_blank');
  };

  // Take the latest 8 readings to show in inspector
  const displayRows = telemetryHistory.slice(-8).reverse();

  return (
    <BentoCard
      colSpan={4}
      tag="DATASET INSPECTOR"
      title={`Tabel Rekaman Data Lapangan — ${region.name}`}
      badge={
        <button
          onClick={handleExport}
          className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors duration-200 cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Unduh Dataset (CSV)</span>
        </button>
      }
    >
      <div className="overflow-x-auto w-full my-2">
        <table className="w-full text-left text-xs text-zinc-300 border-collapse">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] font-semibold text-zinc-400 font-mono uppercase tracking-wider">
              <th className="py-2.5 px-3">Waktu</th>
              <th className="py-2.5 px-3">Wilayah</th>
              <th className="py-2.5 px-3">Curah Hujan</th>
              <th className="py-2.5 px-3">Tinggi Parit</th>
              <th className="py-2.5 px-3">Kelembapan</th>
              <th className="py-2.5 px-3">Suhu</th>
              <th className="py-2.5 px-3">Status Saluran</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04] font-mono text-[11px]">
            {displayRows.length > 0 ? (
              displayRows.map((row, idx) => {
                let timeStr = 'Baru saja';
                if (row.ts) {
                  try {
                    timeStr = new Date(row.ts).toLocaleTimeString('id-ID');
                  } catch {
                    // Fallback
                  }
                }
                const rain = row.rainfall_mm != null ? `${row.rainfall_mm} mm` : '0 mm';
                const water = row.water_level_cm != null ? `${row.water_level_cm} cm` : '40 cm';
                const soil = row.soil_moisture_pct != null ? `${row.soil_moisture_pct}%` : '50%';
                const temp = row.temperature_c != null ? `${row.temperature_c}°C` : '28°C';

                const isWarning = (row.water_level_cm ?? 0) > 100 || (row.rainfall_mm ?? 0) > 20;

                return (
                  <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-2 px-3 text-zinc-400">{timeStr}</td>
                    <td className="py-2 px-3 text-white font-medium">{region.name}</td>
                    <td className="py-2 px-3 text-[#06B6D4] font-bold">{rain}</td>
                    <td className="py-2 px-3 text-[#38BDF8] font-bold">{water}</td>
                    <td className="py-2 px-3 text-[#10B981] font-bold">{soil}</td>
                    <td className="py-2 px-3 text-[#F59E0B]">{temp}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-bold ${
                          isWarning
                            ? 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30'
                            : 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30'
                        }`}
                      >
                        {isWarning ? 'Mendekati Tanggul' : 'Aliran Normal'}
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="py-6 text-center text-zinc-500 font-sans text-xs">
                  Menunggu telemetri pertama untuk wilayah ini...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </BentoCard>
  );
};
