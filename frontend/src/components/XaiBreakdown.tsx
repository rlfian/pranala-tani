import React from 'react';
import { BentoCard } from './BentoCard';
import { RiskFactor } from '../types';
import { BrainCircuit } from 'lucide-react';

interface XaiBreakdownProps {
  factors: RiskFactor[];
}

export const XaiBreakdown: React.FC<XaiBreakdownProps> = ({ factors }) => {
  const categoryColors = {
    kritis: {
      text: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.1)',
      border: 'rgba(239, 68, 68, 0.3)',
      bar: '#EF4444',
    },
    waspada: {
      text: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.1)',
      border: 'rgba(245, 158, 11, 0.3)',
      bar: '#F59E0B',
    },
    aman: {
      text: '#39D353',
      bg: 'rgba(57, 211, 83, 0.1)',
      border: 'rgba(57, 211, 83, 0.3)',
      bar: '#39D353',
    },
  };

  return (
    <BentoCard
      colSpan={2}
      tag="DECOMPOSITION // EXPLAINABLE AI"
      title="Dekomposisi Faktor Penyebab Risiko"
      badge={
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#A855F7]/10 border border-[#A855F7]/30 text-[#A855F7] text-[10px] font-mono uppercase font-bold tracking-wider">
          <BrainCircuit className="w-3.5 h-3.5" />
          <span>RULE ENGINE V1</span>
        </div>
      }
    >
      <div className="space-y-4 my-2">
        {factors && factors.length > 0 ? (
          factors.map((item, index) => {
            const colors = categoryColors[item.kategori] || categoryColors.aman;
            return (
              <div
                key={index}
                className="p-3.5 rounded-2xl bg-black/40 border border-white/5 space-y-2 hover:border-white/15 transition-colors duration-200"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold uppercase text-zinc-300">
                    {item.faktor.replace(/_/g, ' ')}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-zinc-400">
                      {item.nilai_terukur} {item.satuan} <span className="text-zinc-600">/ ambang {item.ambang_batas}</span>
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase font-bold"
                      style={{
                        backgroundColor: colors.bg,
                        border: `1px solid ${colors.border}`,
                        color: colors.text,
                      }}
                    >
                      {item.kategori}
                    </span>
                  </div>
                </div>

                {/* Score Contribution Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-zinc-500">
                    <span>Kontribusi Skor: +{item.kontribusi_skor}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, item.kontribusi_skor * 2.5)}%`,
                        backgroundColor: colors.bar,
                      }}
                    />
                  </div>
                </div>

                <p className="text-xs text-zinc-400 font-normal leading-relaxed">
                  {item.deskripsi}
                </p>
              </div>
            );
          })
        ) : (
          <div className="py-8 text-center text-zinc-600 font-mono text-xs">
            Belum ada faktor risiko aktif terdeteksi.
          </div>
        )}
      </div>
    </BentoCard>
  );
};
