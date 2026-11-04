import React from 'react';
import { TelemetryPayload } from '../types';
import { Battery, CloudRain, Droplet, Waves } from 'lucide-react';

interface TelemetryGaugesProps {
  telemetry: TelemetryPayload | null;
}

export const TelemetryGauges: React.FC<TelemetryGaugesProps> = ({ telemetry }) => {
  const metrics = [
    {
      label: 'CURAH HUJAN',
      value: telemetry?.rainfall_mm != null ? `${telemetry.rainfall_mm} mm` : '—',
      icon: CloudRain,
      color: '#00F5FF',
      sub: 'Sensor Tipping Bucket',
    },
    {
      label: 'MUKA AIR SALURAN',
      value: telemetry?.water_level_cm != null ? `${telemetry.water_level_cm} cm` : '—',
      icon: Waves,
      color: '#38BDF8',
      sub: 'Ultrasonic Depth Gauge',
    },
    {
      label: 'KELEMBAPAN TANAH',
      value: telemetry?.soil_moisture_pct != null ? `${telemetry.soil_moisture_pct}%` : '—',
      icon: Droplet,
      color: '#39D353',
      sub: 'Capacitive Soil Sensor',
    },
    {
      label: 'BATERAI & SUHU',
      value: telemetry?.battery_pct != null ? `${telemetry.battery_pct}%` : '—',
      icon: Battery,
      color: telemetry?.battery_pct && telemetry.battery_pct < 20 ? '#EF4444' : '#A855F7',
      sub: telemetry?.temperature_c != null ? `${telemetry.temperature_c}°C / ${telemetry.humidity_pct}% RH` : 'Telemetry Node',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
      {metrics.map((m, i) => {
        const Icon = m.icon;
        return (
          <div
            key={i}
            className="p-5 rounded-3xl bg-[#0A0A0A] border border-white/5 hover:border-white/20 transition-colors duration-300 flex flex-col justify-between"
            style={{
              boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.03)',
            }}
          >
            <div className="flex items-center justify-between text-zinc-500 text-xs font-mono">
              <span className="tracking-[0.2em]">{m.label}</span>
              <Icon className="w-4 h-4" style={{ color: m.color }} />
            </div>
            <div className="my-4">
              <span className="text-3xl md:text-4xl font-black tabular-nums tracking-tight text-white">
                {m.value}
              </span>
              <p className="text-[11px] font-mono text-zinc-500 mt-1">{m.sub}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
