import React, { useState } from 'react';
import { BentoCard } from './BentoCard';
import { MapPin, Navigation, Send, CloudSun, Check, ChevronRight } from 'lucide-react';

export interface RegionData {
  id: string;
  name: string;
  province: string;
  island: string;
  lat: number;
  lon: number;
  area_ha: number;
  main_crop: string;
  tanggul_capacity_cm: number;
  x: number;
  y: number;
  status?: 'NORMAL' | 'WASPADA' | 'SIAGA';
  rainfall_forecast?: number;
  temp_forecast?: number;
}

const REGIONS: RegionData[] = [
  {
    id: 'sumut-deliserdang',
    name: 'Deli Serdang',
    province: 'Sumatera Utara',
    island: 'Sumatera',
    lat: 3.5852,
    lon: 98.6756,
    area_ha: 62000,
    main_crop: 'Padi Ciherang Unggul',
    tanggul_capacity_cm: 155,
    x: 14,
    y: 28,
    status: 'NORMAL',
    rainfall_forecast: 2.1,
    temp_forecast: 29.5,
  },
  {
    id: 'jabar-karawang',
    name: 'Karawang (Pantura)',
    province: 'Jawa Barat',
    island: 'Jawa',
    lat: -6.3050,
    lon: 107.3072,
    area_ha: 97000,
    main_crop: 'Padi Inpari 32 & Ciherang',
    tanggul_capacity_cm: 160,
    x: 28,
    y: 65,
    status: 'SIAGA',
    rainfall_forecast: 38.5,
    temp_forecast: 27.2,
  },
  {
    id: 'jabar-indramayu',
    name: 'Indramayu (Tarum Timur)',
    province: 'Jawa Barat',
    island: 'Jawa',
    lat: -6.5599,
    lon: 108.3249,
    area_ha: 115000,
    main_crop: 'Padi Mekongga Pantura',
    tanggul_capacity_cm: 170,
    x: 33,
    y: 66,
    status: 'WASPADA',
    rainfall_forecast: 18.2,
    temp_forecast: 28.0,
  },
  {
    id: 'jateng-klaten',
    name: 'Klaten (Solo Raya)',
    province: 'Jawa Tengah',
    island: 'Jawa',
    lat: -7.7056,
    lon: 110.6015,
    area_ha: 42000,
    main_crop: 'Padi Rojolele Srinuk',
    tanggul_capacity_cm: 150,
    x: 37,
    y: 71,
    status: 'NORMAL',
    rainfall_forecast: 4.5,
    temp_forecast: 28.4,
  },
  {
    id: 'jatim-ngawi',
    name: 'Ngawi (DAS Solo)',
    province: 'Jawa Timur',
    island: 'Jawa',
    lat: -7.4039,
    lon: 111.4455,
    area_ha: 55000,
    main_crop: 'Padi Inpari 42 Aluvial',
    tanggul_capacity_cm: 180,
    x: 41,
    y: 70,
    status: 'NORMAL',
    rainfall_forecast: 0.8,
    temp_forecast: 29.8,
  },
  {
    id: 'kalsel-baritokuala',
    name: 'Barito Kuala',
    province: 'Kalimantan Selatan',
    island: 'Kalimantan',
    lat: -3.3194,
    lon: 114.5908,
    area_ha: 58000,
    main_crop: 'Padi Pasang Surut Siam Unus',
    tanggul_capacity_cm: 175,
    x: 48,
    y: 52,
    status: 'NORMAL',
    rainfall_forecast: 5.2,
    temp_forecast: 31.0,
  },
  {
    id: 'bali-tabanan',
    name: 'Tabanan (Subang Subak)',
    province: 'Bali',
    island: 'Bali',
    lat: -8.5411,
    lon: 115.1246,
    area_ha: 22000,
    main_crop: 'Padi Merah Jatiluwih UNESCO',
    tanggul_capacity_cm: 140,
    x: 50,
    y: 74,
    status: 'NORMAL',
    rainfall_forecast: 1.5,
    temp_forecast: 27.5,
  },
  {
    id: 'sulsel-sidrap',
    name: 'Sidrap (Sidenreng Rappang)',
    province: 'Sulawesi Selatan',
    island: 'Sulawesi',
    lat: -3.9272,
    lon: 119.7997,
    area_ha: 48000,
    main_crop: 'Padi Ciliwung Lumbung Timur',
    tanggul_capacity_cm: 165,
    x: 60,
    y: 53,
    status: 'WASPADA',
    rainfall_forecast: 14.0,
    temp_forecast: 29.1,
  },
  {
    id: 'papua-merauke',
    name: 'Merauke (Food Estate)',
    province: 'Papua Selatan',
    island: 'Papua',
    lat: -8.4991,
    lon: 140.4011,
    area_ha: 120000,
    main_crop: 'Padi Inpara Rawa Aluvial',
    tanggul_capacity_cm: 200,
    x: 90,
    y: 76,
    status: 'NORMAL',
    rainfall_forecast: 3.2,
    temp_forecast: 32.0,
  },
];

interface IndonesiaMapProps {
  selectedRegionId?: string;
  onSelectRegion?: (region: RegionData) => void;
}

export const IndonesiaMap: React.FC<IndonesiaMapProps> = ({
  selectedRegionId = 'jabar-karawang',
  onSelectRegion,
}) => {
  const [selected, setSelected] = useState<RegionData>(
    REGIONS.find((r) => r.id === selectedRegionId) || REGIONS[1]
  );
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);

  const handleSelect = (r: RegionData) => {
    setSelected(r);
    if (onSelectRegion) onSelectRegion(r);
  };

  const handleSendTelegram = async () => {
    setDispatchStatus('Mengirim...');
    try {
      const res = await fetch('/api/v1/telegram/dispatch-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          region_name: selected.name,
          status_level: selected.status === 'SIAGA' ? 'SIAGA BANJIR' : selected.status === 'WASPADA' ? 'WASPADA ANOMALI' : 'KONDISI AMAN',
          skor: selected.status === 'SIAGA' ? 82 : selected.status === 'WASPADA' ? 48 : 15,
        }),
      });
      if (res.ok) {
        setDispatchStatus('Terkirim ke Telegram!');
      } else {
        setDispatchStatus('Gagal kirim');
      }
    } catch {
      setDispatchStatus('Error');
    }
    setTimeout(() => setDispatchStatus(null), 3500);
  };

  return (
    <BentoCard
      colSpan={4}
      tag="PETA SENTRA PADI NASIONAL"
      title="Jaringan Pemantauan Agroklimat Seluruh Indonesia"
      badge={
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-bold">
          <Navigation className="w-3.5 h-3.5" />
          <span>9 Lumbung Pangan Terkoneksi</span>
        </div>
      }
    >
      <div className="space-y-6 my-2">
        {/* Interactive Map Visual Stage */}
        <div className="relative w-full h-[260px] sm:h-[320px] rounded-2xl bg-[#090A0B] border border-white/[0.08] overflow-hidden flex items-center justify-center p-4">
          {/* Subtle Grid Lines */}
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />

          {/* SVG Map of Indonesia (Simplified Silhouette Outline) */}
          <svg
            viewBox="0 0 1000 450"
            className="w-full h-full opacity-60 pointer-events-none"
            fill="none"
            stroke="currentColor"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Sumatera */}
            <path
              d="M80 80 L180 200 L220 280 L190 320 L150 280 L100 160 Z"
              fill="#181A1D"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="1.5"
            />
            {/* Jawa & Bali */}
            <path
              d="M230 310 L440 330 L460 345 L540 345 L520 365 L220 340 Z"
              fill="#181A1D"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="1.5"
            />
            {/* Kalimantan */}
            <path
              d="M360 140 L480 130 L520 210 L470 270 L380 260 L340 200 Z"
              fill="#181A1D"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="1.5"
            />
            {/* Sulawesi */}
            <path
              d="M560 150 L640 160 L610 240 L650 280 L590 300 L560 220 Z"
              fill="#181A1D"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="1.5"
            />
            {/* Papua */}
            <path
              d="M750 180 L880 180 L960 250 L940 370 L830 350 L780 270 Z"
              fill="#181A1D"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="1.5"
            />
          </svg>

          {/* Interactive Regional Hotspot Pins */}
          {REGIONS.map((r) => {
            const isSelected = selected.id === r.id;
            const statusColor =
              r.status === 'SIAGA' ? '#EF4444' : r.status === 'WASPADA' ? '#F59E0B' : '#10B981';

            return (
              <button
                key={r.id}
                onClick={() => handleSelect(r)}
                style={{ left: `${r.x}%`, top: `${r.y}%` }}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none transition-transform duration-200 hover:scale-125"
                title={`${r.name} - ${r.province}`}
              >
                {/* Pulsing ring */}
                <span
                  className="absolute -inset-1.5 rounded-full animate-ping opacity-60"
                  style={{ backgroundColor: statusColor }}
                />
                {/* Active selection glow */}
                {isSelected && (
                  <span
                    className="absolute -inset-3 rounded-full border-2 border-white animate-pulse"
                    style={{ borderColor: statusColor }}
                  />
                )}
                {/* Central Dot Pin */}
                <span
                  className="relative flex items-center justify-center w-5 h-5 rounded-full text-white shadow-lg border border-white/40"
                  style={{ backgroundColor: statusColor }}
                >
                  <MapPin className="w-3 h-3 text-white" />
                </span>
                {/* Hover Tooltip Label */}
                <span className="absolute bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-[#181A1D] border border-white/20 text-[10px] text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20 shadow-md">
                  {r.name}
                </span>
              </button>
            );
          })}

          <div className="absolute bottom-3 left-4 text-[10px] text-zinc-500 font-mono">
            💡 Klik titik pulau untuk memeriksa data cuaca & lahan spesifik wilayah tersebut.
          </div>
        </div>

        {/* Selected Region Detailed Inspector Card */}
        <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.08] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                {selected.island}
              </span>
              <span className="text-sm md:text-base font-bold text-white">
                {selected.name}, {selected.province}
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Sentra pangan padi seluas <strong>{selected.area_ha.toLocaleString('id-ID')} hektar</strong>. Komoditas andalan: <strong>{selected.main_crop}</strong>. Batas aman tanggul parit: <strong>{selected.tanggul_capacity_cm} cm</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono pt-1">
              <span className="text-zinc-400">
                Koordinat: <span className="text-white">{selected.lat.toFixed(4)}, {selected.lon.toFixed(4)}</span>
              </span>
              <span className="text-zinc-400">
                Prakiraan Hujan 24 Jam: <span className="text-[#06B6D4] font-bold">{selected.rainfall_forecast} mm</span>
              </span>
              <span className="text-zinc-400">
                Suhu Rata-rata: <span className="text-[#F59E0B] font-bold">{selected.temp_forecast}°C</span>
              </span>
            </div>
          </div>

          {/* Quick Action for this Region */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch gap-2.5 w-full lg:w-auto shrink-0">
            <button
              onClick={handleSendTelegram}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0284C7]/20 hover:bg-[#0284C7]/30 border border-[#0284C7]/40 text-xs font-bold text-[#38BDF8] transition-colors duration-200 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{dispatchStatus || 'Kirim Peringatan ke Telegram'}</span>
            </button>
            <div className="text-center text-[10px] text-zinc-500 font-mono">
              Notifikasi darurat langsung masuk ke HP verifikator
            </div>
          </div>
        </div>
      </div>
    </BentoCard>
  );
};
