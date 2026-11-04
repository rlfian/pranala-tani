import React from 'react';
import { BentoCard } from './BentoCard';
import { RiskFactor } from '../types';
import { HelpCircle } from 'lucide-react';

interface XaiBreakdownProps {
  factors: RiskFactor[];
}

export const XaiBreakdown: React.FC<XaiBreakdownProps> = ({ factors }) => {
  const categoryConfig = {
    kritis: {
      label: 'Kritis / Berbahaya',
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.12)',
      border: 'rgba(239, 68, 68, 0.35)',
    },
    waspada: {
      label: 'Perlu Waspada',
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.35)',
    },
    aman: {
      label: 'Batas Aman',
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.35)',
    },
  };

  const factorTitleMap: Record<string, string> = {
    akumulasi_hujan_3_jam: 'Curah Hujan Akumulasi 3 Jam',
    laju_kenaikan_air: 'Laju Kenaikan Air Saluran Parit',
    saturasi_kelembapan_tanah: 'Tingkat Kejenuhan Air Tanah',
    suhu_ekstrem: 'Suhu Udara Sekitar Tanaman',
    tekanan_atmosfer_rendah: 'Tekanan Udara (Potensi Badai)',
  };

  return (
    <BentoCard
      colSpan={2}
      tag="TRANSPARANSI KEPUTUSAN"
      title="Mengapa Status Ini Muncul? (Faktor Penyebab)"
      badge={
        <span className="flex items-center gap-1 text-xs text-zinc-400">
          <HelpCircle className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Explainable AI</span>
        </span>
      }
    >
      <div className="space-y-3.5 my-2">
        {factors && factors.length > 0 ? (
          factors.map((item, index) => {
            const config = categoryConfig[item.kategori] || categoryConfig.aman;
            const factorTitle = factorTitleMap[item.faktor] || item.faktor.replace(/_/g, ' ');

            return (
              <div
                key={index}
                className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2 hover:border-white/[0.15] transition-colors duration-200"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs md:text-sm font-bold text-white">
                    {factorTitle}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-zinc-300">
                      {item.nilai_terukur} {item.satuan}{' '}
                      <span className="text-zinc-500 font-sans">(Batas: {item.ambang_batas})</span>
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide"
                      style={{
                        backgroundColor: config.bg,
                        border: `1px solid ${config.border}`,
                        color: config.color,
                      }}
                    >
                      {config.label}
                    </span>
                  </div>
                </div>

                {/* Score Contribution Progress Bar */}
                <div className="space-y-1">
                  <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, item.kontribusi_skor * 2.8)}%`,
                        backgroundColor: config.color,
                      }}
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-normal leading-relaxed">
                  {item.deskripsi}
                </p>
              </div>
            );
          })
        ) : (
          <div className="py-8 text-center text-zinc-500 text-xs">
            Seluruh parameter agroklimat saat ini berada dalam batas normal.
          </div>
        )}
      </div>
    </BentoCard>
  );
};
