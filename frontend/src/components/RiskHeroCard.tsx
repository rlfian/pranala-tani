import React from 'react';
import { BentoCard } from './BentoCard';
import { RiskEvaluation, StatusLevel } from '../types';
import { AlertCircle, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';

interface RiskHeroCardProps {
  risk: RiskEvaluation | null;
}

export const RiskHeroCard: React.FC<RiskHeroCardProps> = ({ risk }) => {
  const level: StatusLevel = risk?.status_level || 'NORMAL';
  const score = risk?.skor_risiko ?? 0;

  const statusConfig = {
    NORMAL: {
      title: 'Kondisi Sawah: AMAN & IDEAL',
      badge: 'AMAN',
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.35)',
      icon: CheckCircle2,
      summary: 'Kondisi air, kelembapan tanah, dan curah hujan berada dalam batas vegetatif yang sehat.',
    },
    WASPADA: {
      title: 'Kondisi Sawah: PERLU PERHATIAN (WASPADA)',
      badge: 'WASPADA',
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.35)',
      icon: AlertCircle,
      summary: 'Hujan mulai lebat atau saluran air mulai terisi cepat. Petani disarankan meninjau pintu air.',
    },
    SIAGA: {
      title: 'Kondisi Sawah: SIAGA BANJIR',
      badge: 'SIAGA BANJIR',
      color: '#F97316',
      bg: 'rgba(249, 115, 22, 0.15)',
      border: 'rgba(249, 115, 22, 0.4)',
      icon: ShieldAlert,
      summary: 'Air mendekati batas kapasitas pembuang sawah. Potensi genangan tinggi jika hujan berlanjut.',
    },
    AWAS: {
      title: 'Kondisi Sawah: AWAS BAHAYA BANJIR!',
      badge: 'AWAS BAHAYA',
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.18)',
      border: 'rgba(239, 68, 68, 0.45)',
      icon: ShieldAlert,
      summary: 'Genangan air kritis! Segera buka seluruh pintu pelimpas dan evakuasi peralatan mesin pompa.',
    },
  }[level];

  const Icon = statusConfig.icon;

  return (
    <BentoCard
      colSpan={2}
      tag="STATUS LAHAN SAWAH"
      title={statusConfig.title}
      badge={
        <div
          className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide"
          style={{
            backgroundColor: statusConfig.bg,
            border: `1px solid ${statusConfig.border}`,
            color: statusConfig.color,
          }}
        >
          <Icon className="w-4 h-4" />
          <span>{statusConfig.badge}</span>
        </div>
      }
    >
      <div className="space-y-5 my-auto">
        {/* Score & Visual Gauge Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05]">
          <div>
            <div className="text-xs font-medium text-zinc-400">
              Indikator Potensi Gangguan Cuaca
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span
                className="text-4xl md:text-5xl font-black tabular-nums tracking-tight"
                style={{ color: statusConfig.color }}
              >
                {score}
              </span>
              <span className="text-base text-zinc-500 font-medium">/ 100 Poin</span>
            </div>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm">
              {statusConfig.summary}
            </p>
          </div>

          {/* Meter Bar */}
          <div className="sm:w-44 space-y-2">
            <div className="flex justify-between text-[11px] font-medium text-zinc-400">
              <span>Aman</span>
              <span>Waspada</span>
              <span>Siaga</span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-white/5 p-0.5 border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.max(5, score))}%`,
                  backgroundColor: statusConfig.color,
                }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
        </div>

        {/* Actionable Farmers Guidance */}
        <div className="p-4 rounded-2xl bg-[#181A1D] border border-white/[0.08] space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#10B981]">
            <Sparkles className="w-4 h-4" />
            <span>Petunjuk Tindakan Segera Petani</span>
          </div>
          <div className="text-sm text-slate-200 leading-relaxed font-normal whitespace-pre-line">
            {risk?.rekomendasi_tindakan || 'Kondisi aman. Tetap lakukan pemantauan harian seperti biasa.'}
          </div>
        </div>
      </div>
    </BentoCard>
  );
};
