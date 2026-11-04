import React from 'react';
import { BentoCard } from './BentoCard';
import { FusionConfidence, FusionResult } from '../types';
import { CloudRain, Cpu, Droplets, Gauge, Thermometer } from 'lucide-react';

interface FusionMatrixProps {
  fusion: FusionResult | null;
}

export const FusionMatrix: React.FC<FusionMatrixProps> = ({ fusion }) => {
  const confidence: FusionConfidence = fusion?.confidence || 'OFFLINE_SENSOR_ONLY';

  const confidenceConfig = {
    HIGH: {
      label: 'HIGH CONSENSUS (3 SUMBER)',
      color: '#39D353',
      bg: 'rgba(57, 211, 83, 0.1)',
      border: 'rgba(57, 211, 83, 0.3)',
    },
    MEDIUM: {
      label: 'MEDIUM CONSENSUS (2 SUMBER)',
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.1)',
      border: 'rgba(245, 158, 11, 0.3)',
    },
    LOW_DEGRADED: {
      label: 'LOW DEGRADED (1 SUMBER)',
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.1)',
      border: 'rgba(239, 68, 68, 0.3)',
    },
    OFFLINE_SENSOR_ONLY: {
      label: 'OFFLINE / SENSOR ONLY',
      color: '#71717A',
      bg: 'rgba(113, 113, 122, 0.1)',
      border: 'rgba(113, 113, 122, 0.3)',
    },
  }[confidence];

  return (
    <BentoCard
      colSpan={2}
      tag="DATA FUSION // STATISTICAL CONSENSUS"
      title="Fusi Multi-Sumber Cuaca Makro"
      badge={
        <div
          className="px-2.5 py-1 rounded-full font-mono text-[10px] uppercase font-bold tracking-wider"
          style={{
            backgroundColor: confidenceConfig.bg,
            border: `1px solid ${confidenceConfig.border}`,
            color: confidenceConfig.color,
          }}
        >
          {confidenceConfig.label}
        </div>
      }
    >
      <div className="space-y-4 my-auto">
        {/* Consensus Metric Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-2xl bg-black/40 border border-white/5 space-y-1">
            <div className="flex items-center gap-1.5 text-zinc-500 text-[10px] font-mono">
              <CloudRain className="w-3.5 h-3.5 text-[#00F5FF]" />
              <span>HUJAN FUSI</span>
            </div>
            <div className="text-xl font-black tabular-nums text-white">
              {fusion?.consensus_rainfall_mm != null ? `${fusion.consensus_rainfall_mm} mm` : '—'}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-black/40 border border-white/5 space-y-1">
            <div className="flex items-center gap-1.5 text-zinc-500 text-[10px] font-mono">
              <Thermometer className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>SUHU UDARA</span>
            </div>
            <div className="text-xl font-black tabular-nums text-white">
              {fusion?.consensus_temperature_c != null ? `${fusion.consensus_temperature_c}°C` : '—'}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-black/40 border border-white/5 space-y-1">
            <div className="flex items-center gap-1.5 text-zinc-500 text-[10px] font-mono">
              <Droplets className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>KELEMBAPAN</span>
            </div>
            <div className="text-xl font-black tabular-nums text-white">
              {fusion?.consensus_humidity_pct != null ? `${fusion.consensus_humidity_pct}%` : '—'}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-black/40 border border-white/5 space-y-1">
            <div className="flex items-center gap-1.5 text-zinc-500 text-[10px] font-mono">
              <Gauge className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>TEKANAN</span>
            </div>
            <div className="text-xl font-black tabular-nums text-white">
              {fusion?.consensus_pressure_hpa != null ? `${fusion.consensus_pressure_hpa} hPa` : '—'}
            </div>
          </div>
        </div>

        {/* Source Status & Outlier Filtering Details */}
        <div className="p-3.5 rounded-2xl bg-black/50 border border-white/5 space-y-2 text-xs font-mono">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-[#00F5FF]" />
              Sumber Terverifikasi:
            </span>
            <span className="text-white">
              {fusion?.sources_queried?.join(', ') || 'Menghubungkan...'}
            </span>
          </div>

          <div className="flex items-center justify-between text-zinc-400">
            <span>Pencilan Dieliminasi:</span>
            <span className={fusion?.rejected_outliers && fusion.rejected_outliers.length > 0 ? 'text-[#EF4444]' : 'text-[#39D353]'}>
              {fusion?.rejected_outliers && fusion.rejected_outliers.length > 0
                ? fusion.rejected_outliers.join(', ')
                : 'Nihil (Konsensus Stabil)'}
            </span>
          </div>
        </div>
      </div>
    </BentoCard>
  );
};
