import React from 'react';
import { TelemetryPayload } from '../types';
import { BatteryCharging, CloudRain, Droplets, Waves } from 'lucide-react';

interface TelemetryGaugesProps {
  telemetry: TelemetryPayload | null;
}

export const TelemetryGauges: React.FC<TelemetryGaugesProps> = ({ telemetry }) => {
  // Agricultural evaluation logic for farmers
  const rainVal = telemetry?.rainfall_mm ?? 0;
  const rainStatus =
    rainVal > 25
      ? { label: 'Hujan Lebat', color: '#EF4444', desc: 'Batas aman < 20 mm' }
      : rainVal > 5
      ? { label: 'Hujan Sedang', color: '#F59E0B', desc: 'Drainase masih aman' }
      : { label: 'Gerimis / Kering', color: '#10B981', desc: 'Kondisi ideal' };

  const waterVal = telemetry?.water_level_cm ?? 0;
  const waterStatus =
    waterVal > 150
      ? { label: 'Bibir Tanggul Kritis', color: '#EF4444', desc: 'Kapasitas parit: 160 cm' }
      : waterVal > 90
      ? { label: 'Saluran Terisi Penuh', color: '#F59E0B', desc: 'Normal: 40–80 cm' }
      : { label: 'Ketinggian Normal', color: '#10B981', desc: 'Aliran lancar' };

  const soilVal = telemetry?.soil_moisture_pct ?? 0;
  const soilStatus =
    soilVal > 80
      ? { label: 'Tanah Jenuh Air', color: '#EF4444', desc: 'Optimal: 55–75%' }
      : soilVal < 30
      ? { label: 'Tanah Kering / Retak', color: '#F59E0B', desc: 'Perlu pengairan' }
      : { label: 'Kelembapan Optimal', color: '#10B981', desc: 'Bagus untuk akar' };

  const battVal = telemetry?.battery_pct ?? 95;
  const tempVal = telemetry?.temperature_c != null ? `${telemetry.temperature_c}°C` : '27°C';
  const humVal = telemetry?.humidity_pct != null ? `${telemetry.humidity_pct}%` : '80%';

  const metrics = [
    {
      title: 'Curah Hujan Lahan',
      value: telemetry?.rainfall_mm != null ? `${telemetry.rainfall_mm} mm` : '0 mm',
      status: rainStatus,
      icon: CloudRain,
      sub: 'Penakar Otomatis',
    },
    {
      title: 'Tinggi Air Saluran',
      value: telemetry?.water_level_cm != null ? `${telemetry.water_level_cm} cm` : '40 cm',
      status: waterStatus,
      icon: Waves,
      sub: 'Sensor Kedalaman Parit',
    },
    {
      title: 'Kelembapan Tanah Sawah',
      value: telemetry?.soil_moisture_pct != null ? `${telemetry.soil_moisture_pct}%` : '50%',
      status: soilStatus,
      icon: Droplets,
      sub: 'Kandungan Air Tanah',
    },
    {
      title: 'Suhu & Daya Alat',
      value: `${tempVal}`,
      status: {
        label: `Baterai ${battVal}%`,
        color: battVal > 20 ? '#10B981' : '#EF4444',
        desc: `Kelembapan udara ${humVal}`,
      },
      icon: BatteryCharging,
      sub: 'Daya Panel Surya Node',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
      {metrics.map((m, i) => {
        const Icon = m.icon;
        return (
          <div
            key={i}
            className="p-5 rounded-3xl bg-[#111315] border border-white/[0.07] hover:border-white/[0.18] transition-colors duration-300 flex flex-col justify-between"
            style={{
              boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.02)',
            }}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-300 tracking-wide">{m.title}</span>
              <Icon className="w-4 h-4 text-zinc-400" />
            </div>

            <div className="my-3">
              <span className="text-3xl md:text-4xl font-black tabular-nums tracking-tight text-white">
                {m.value}
              </span>
              <div className="flex items-center gap-2 mt-2">
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ backgroundColor: m.status.color }}
                />
                <span
                  className="text-xs font-bold"
                  style={{ color: m.status.color }}
                >
                  {m.status.label}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1">{m.status.desc}</p>
            </div>

            <div className="pt-2.5 border-t border-white/[0.05] text-[10px] text-zinc-500 font-mono">
              {m.sub}
            </div>
          </div>
        );
      })}
    </div>
  );
};
