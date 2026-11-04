import React from 'react';
import { BentoCard } from './BentoCard';
import { RiskEvaluation, StatusLevel } from '../types';
import { AlertTriangle, CheckCircle, ShieldCheck } from 'lucide-react';

interface RiskHeroCardProps {
  risk: RiskEvaluation | null;
}

export const RiskHeroCard: React.FC<RiskHeroCardProps> = ({ risk }) => {
  const level: StatusLevel = risk?.status_level || 'NORMAL';
  const score = risk?.skor_risiko ?? 0;

  const statusConfig = {
    NORMAL: {
      color: '#39D353',
      bg: 'rgba(57, 211, 83, 0.1)',
      border: 'rgba(57, 211, 83, 0.3)',
      icon: ShieldCheck,
      desc: 'Parameter agroklimat dalam batas aman vegetatif.',
    },
    WASPADA: {
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.1)',
      border: 'rgba(245, 158, 11, 0.3)',
      icon: AlertTriangle,
      desc: 'Terdeteksi anomali hidrometeorologi awal. Tingkatkan pengawasan.',
    },
    SIAGA: {
      color: '#F97316',
      bg: 'rgba(249, 115, 22, 0.1)',
      border: 'rgba(249, 115, 22, 0.3)',
      icon: AlertTriangle,
      desc: 'Ambang kritis terlampaui. Bersiap lakukan intervensi lapangan.',
    },
    AWAS: {
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.1)',
      border: 'rgba(239, 68, 68, 0.3)',
      icon: AlertTriangle,
      desc: 'Bahaya hidrometeorologi tinggi. Segera evakuasi aset atau buka pintu pelimpas.',
    },
  }[level];

  const Icon = statusConfig.icon;

  return (
    <BentoCard
      colSpan={2}
      tag="ENGINE // XAI RISK EVALUATION"
      title="Status Risiko Agroklimat"
      badge={
        <div
          className="flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-xs uppercase font-bold tracking-wider"
          style={{
            backgroundColor: statusConfig.bg,
            border: `1px solid ${statusConfig.border}`,
            color: statusConfig.color,
          }}
        >
          <Icon className="w-3.5 h-3.5" />
          <span>{level}</span>
        </div>
      }
    >
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 my-4">
        {/* Score Typography */}
        <div className="space-y-1">
          <span className="font-mono text-xs text-zinc-500 uppercase tracking-widest">
            SKOR ANCAMAN KOMPOSIT
          </span>
          <div className="flex items-baseline gap-2">
            <span
              className="text-5xl md:text-6xl font-black tracking-tight tabular-nums"
              style={{ color: statusConfig.color }}
            >
              {score}
            </span>
            <span className="text-xl font-mono text-zinc-600">/100</span>
          </div>
          <p className="text-xs text-zinc-400 max-w-sm mt-1">
            {statusConfig.desc}
          </p>
        </div>

        {/* Visual Score Ring / Bar */}
        <div className="w-full md:w-48 space-y-2">
          <div className="flex justify-between text-[10px] font-mono text-zinc-500 uppercase">
            <span>Aman</span>
            <span>Waspada</span>
            <span>Kritis</span>
          </div>
          <div className="h-3 w-full rounded-full bg-white/5 overflow-hidden p-0.5 border border-white/5">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(0, score))}%`,
                backgroundColor: statusConfig.color,
              }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-zinc-600">
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>
      </div>

      {/* Field Recommendation Box */}
      <div className="mt-4 p-4 rounded-2xl bg-black/50 border border-white/5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-mono text-[#00F5FF] uppercase tracking-wider">
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Rekomendasi Tindakan Lapangan</span>
        </div>
        <p className="text-sm text-zinc-300 font-normal leading-relaxed whitespace-pre-line">
          {risk?.rekomendasi_tindakan || 'Menunggu kalkulasi evaluasi risiko...'}
        </p>
      </div>
    </BentoCard>
  );
};
