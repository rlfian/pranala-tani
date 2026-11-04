import React, { useState } from 'react';
import { BentoCard } from './BentoCard';
import { HumanValidation } from '../types';
import { CheckCircle2, MessageSquare, Send, ShieldAlert, XCircle } from 'lucide-react';

interface ValidationCardProps {
  validation?: HumanValidation;
  eventId?: string;
}

export const ValidationCard: React.FC<ValidationCardProps> = ({
  validation,
  eventId,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const status = validation?.status || 'PENDING';

  const statusMap = {
    PENDING: {
      label: 'Menunggu Konfirmasi Lapangan',
      badge: 'PENDING',
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.35)',
      desc: 'Peringatan telah diteruskan ke bot Telegram. Menunggu petugas PPL atau ketua kelompok tani memeriksa kondisi parit sawah nyata.',
    },
    VALIDATED: {
      label: 'Terverifikasi Valid oleh Petugas',
      badge: 'TERVERIFIKASI',
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.35)',
      desc: 'Kondisi telah dipastikan di lapangan. Peringatan dini ini sah dan warga sekitar dapat mengambil langkah antisipasi.',
    },
    DISMISSED: {
      label: 'Ditandai Sebagai False Alarm',
      badge: 'DIABAIKAN',
      color: '#94A3B8',
      bg: 'rgba(148, 163, 184, 0.12)',
      border: 'rgba(148, 163, 184, 0.35)',
      desc: 'Petugas menyatakan kondisi parit aman atau anomali sensor sementara. Alarm dinonaktifkan.',
    },
  }[status];

  const handleAction = async (action: 'VALIDATE' | 'DISMISS') => {
    if (!eventId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await fetch('/api/v1/validation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_id: eventId,
          action,
          user_id: 'web-cockpit',
          username: 'PPL_Karawang_Web',
          note: action === 'VALIDATE' ? 'Diverifikasi langsung via Cockpit Web' : 'Diabaikan via Cockpit Web',
        }),
      });
    } catch (e) {
      console.error('Validation action failed:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BentoCard
      colSpan={2}
      tag="HUMAN-IN-THE-LOOP"
      title="Verifikasi Lapangan (Petugas PPL)"
      badge={
        <span
          className="px-3 py-1 rounded-full text-xs font-bold tracking-wide"
          style={{
            backgroundColor: statusMap.bg,
            border: `1px solid ${statusMap.border}`,
            color: statusMap.color,
          }}
        >
          {statusMap.badge}
        </span>
      }
    >
      <div className="space-y-4 my-auto">
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Kode Peringatan:</span>
            <span className="font-mono text-white font-medium">{eventId || 'evt-standby'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Petugas Pemeriksa:</span>
            <span className="text-[#38BDF8] font-semibold flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              {validation?.verified_by ? `@${validation.verified_by}` : 'Penyuluh Lapangan'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Saluran Verifikasi:</span>
            <span className="text-zinc-200 flex items-center gap-1">
              <Send className="w-3 h-3 text-[#38BDF8]" />
              {validation?.channel ? validation.channel.toUpperCase() : 'TELEGRAM DUA-ARAH'}
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          {statusMap.desc}
        </p>

        {/* Action Buttons for Field Quick Verification */}
        {status === 'PENDING' && eventId && (
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => handleAction('VALIDATE')}
              disabled={isSubmitting}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#10B981]/20 hover:bg-[#10B981]/30 border border-[#10B981]/40 text-xs font-bold text-[#10B981] transition-colors duration-200 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Konfirmasi Benar</span>
            </button>
            <button
              onClick={() => handleAction('DISMISS')}
              disabled={isSubmitting}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-300 hover:text-white transition-colors duration-200 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>Abaikan (Aman)</span>
            </button>
          </div>
        )}
      </div>
    </BentoCard>
  );
};
