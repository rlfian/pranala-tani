import React from 'react';
import { BentoCard } from './BentoCard';
import { HumanValidation } from '../types';
import { Check, Send, ShieldQuestion, X } from 'lucide-react';

interface ValidationCardProps {
  validation?: HumanValidation;
  eventId?: string;
}

export const ValidationCard: React.FC<ValidationCardProps> = ({
  validation,
  eventId,
}) => {
  const status = validation?.status || 'PENDING';

  const statusMap = {
    PENDING: {
      label: 'PENDING VERIFIKASI',
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.1)',
      border: 'rgba(245, 158, 11, 0.3)',
      desc: 'Peringatan terkirim ke Telegram. Menunggu keputusan PPL / Verifikator.',
    },
    VALIDATED: {
      label: 'TERVERIFIKASI VALID',
      color: '#39D353',
      bg: 'rgba(57, 211, 83, 0.1)',
      border: 'rgba(57, 211, 83, 0.3)',
      desc: 'Peringatan telah dikonfirmasi oleh petugas lapangan.',
    },
    DISMISSED: {
      label: 'DIABAIKAN / FALSE ALARM',
      color: '#71717A',
      bg: 'rgba(113, 113, 122, 0.1)',
      border: 'rgba(113, 113, 122, 0.3)',
      desc: 'Peringatan ditandai sebagai false alarm atau anomali sensor sementara.',
    },
  }[status];

  const handleManualAction = async (action: 'VALIDATE' | 'DISMISS') => {
    if (!eventId) return;
    try {
      await fetch('/api/v1/validation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_id: eventId,
          action,
          user_id: 'web-cockpit',
          username: 'rio_web_admin',
          note: 'Diverifikasi langsung melalui Web Cockpit',
        }),
      });
    } catch (e) {
      console.error('Validation action failed:', e);
    }
  };

  return (
    <BentoCard
      colSpan={2}
      tag="HITL // HUMAN-IN-THE-LOOP"
      title="Verifikasi Telegram PPL"
      badge={
        <div
          className="px-2.5 py-1 rounded-full font-mono text-[10px] uppercase font-bold tracking-wider"
          style={{
            backgroundColor: statusMap.bg,
            border: `1px solid ${statusMap.border}`,
            color: statusMap.color,
          }}
        >
          {statusMap.label}
        </div>
      }
    >
      <div className="space-y-4 my-auto">
        <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-500">EVENT ID:</span>
            <span className="text-zinc-300 font-semibold">{eventId || '—'}</span>
          </div>
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-500">VERIFIKATOR:</span>
            <span className="text-[#00F5FF]">
              {validation?.verified_by ? `@${validation.verified_by}` : 'Menunggu respons...'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-500">SALURAN:</span>
            <span className="text-zinc-300 flex items-center gap-1">
              <Send className="w-3 h-3 text-[#38BDF8]" />
              {validation?.channel ? validation.channel.toUpperCase() : 'TELEGRAM BOT'}
            </span>
          </div>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed font-normal">
          {statusMap.desc}
        </p>

        {/* Action Buttons for Testing/Fallback */}
        {status === 'PENDING' && eventId && (
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => handleManualAction('VALIDATE')}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#39D353]/15 hover:bg-[#39D353]/25 border border-[#39D353]/30 text-xs font-mono text-[#39D353] font-bold transition-colors duration-200"
            >
              <Check className="w-3.5 h-3.5" />
              <span>VALIDASI</span>
            </button>
            <button
              onClick={() => handleManualAction('DISMISS')}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-zinc-400 hover:text-white transition-colors duration-200"
            >
              <X className="w-3.5 h-3.5" />
              <span>ABAIKAN</span>
            </button>
          </div>
        )}
      </div>
    </BentoCard>
  );
};
