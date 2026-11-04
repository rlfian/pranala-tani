import React from 'react';
import { BentoCard } from './BentoCard';
import { FusionConfidence, FusionResult } from '../types';
import { Check, CloudSun, ShieldCheck, Thermometer, Wind } from 'lucide-react';

interface FusionMatrixProps {
  fusion: FusionResult | null;
}

export const FusionMatrix: React.FC<FusionMatrixProps> = ({ fusion }) => {
  const confidence: FusionConfidence = fusion?.confidence || 'OFFLINE_SENSOR_ONLY';

  const confidenceConfig = {
    HIGH: {
      label: 'Sangat Akurat (3 Sumber Cocok)',
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.35)',
    },
    MEDIUM: {
      label: 'Cukup Akurat (2 Sumber)',
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.35)',
    },
    LOW_DEGRADED: {
      label: 'Terbatas (1 Sumber Aktif)',
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.12)',
      border: 'rgba(239, 68, 68, 0.35)',
    },
    OFFLINE_SENSOR_ONLY: {
      label: 'Sensor Lapangan Langsung',
      color: '#94A3B8',
      bg: 'rgba(148, 163, 184, 0.12)',
      border: 'rgba(148, 163, 184, 0.35)',
    },
  }[confidence];

  return (
    <BentoCard
      colSpan={2}
      tag="FUSI CUACA MAKRO"
      title="Prakiraan Cuaca Multi-Sumber Lingkungan"
      badge={
        <span
          className="px-3 py-1 rounded-full text-xs font-bold tracking-wide"
          style={{
            backgroundColor: confidenceConfig.bg,
            border: `1px solid ${confidenceConfig.border}`,
            color: confidenceConfig.color,
          }}
        >
          {confidenceConfig.label}
        </span>
      }
    >
      <div className="space-y-4 my-auto">
        {/* Consensus Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
            <div className="flex items-center gap-1.5 text-zinc-400 text-xs">
              <CloudSun className="w-4 h-4 text-[#06B6D4]" />
              <span>Prediksi Hujan Fusi</span>
            </div>
            <div className="text-2xl font-black tabular-nums text-white">
              {fusion?.consensus_rainfall_mm != null ? `${fusion.consensus_rainfall_mm} mm` : '0 mm'}
            </div>
            <p className="text-[11px] text-zinc-400">Konsensus stasiun sekitar</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
            <div className="flex items-center gap-1.5 text-zinc-400 text-xs">
              <Thermometer className="w-4 h-4 text-[#F59E0B]" />
              <span>Suhu Udara Sekitar</span>
            </div>
            <div className="text-2xl font-black tabular-nums text-white">
              {fusion?.consensus_temperature_c != null ? `${fusion.consensus_temperature_c}°C` : '28°C'}
            </div>
            <p className="text-[11px] text-zinc-400">Kelembapan {fusion?.consensus_humidity_pct ?? 80}%</p>
          </div>
        </div>

        {/* Source Breakdown Table */}
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-zinc-300">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              Stasiun Cuaca yang Dibandingkan:
            </span>
            <span className="font-semibold text-white">
              BMKG, Open-Meteo, Yr.no
            </span>
          </div>

          <div className="flex items-center justify-between text-zinc-300">
            <span>Penyaringan Anomali Data:</span>
            <span className="text-[#10B981] font-semibold flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              {fusion?.rejected_outliers && fusion.rejected_outliers.length > 0
                ? `${fusion.rejected_outliers.length} data palsu dibuang`
                : 'Konsensus Stabil (Semua Cocok)'}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 pt-1 leading-relaxed border-t border-white/[0.05]">
            Sistem membandingkan 3 ramalan cuaca sekaligus agar jika salah satu satelit/server cuaca error atau salah prediksi, data di lahan sawah tidak tertipu.
          </p>
        </div>
      </div>
    </BentoCard>
  );
};
