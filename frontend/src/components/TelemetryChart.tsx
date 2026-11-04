import React from 'react';
import { BentoCard } from './BentoCard';
import { TelemetryPayload } from '../types';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

interface TelemetryChartProps {
  data: TelemetryPayload[];
}

export const TelemetryChart: React.FC<TelemetryChartProps> = ({ data }) => {
  const formattedData = data.map((item, index) => {
    let timeLabel = `-${data.length - index}m`;
    if (item.ts) {
      try {
        const d = new Date(item.ts);
        timeLabel = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      } catch {
        // Fallback
      }
    }
    return {
      time: timeLabel,
      rainfall: item.rainfall_mm != null ? Number(item.rainfall_mm.toFixed(1)) : 0,
      waterLevel: item.water_level_cm != null ? Number(item.water_level_cm.toFixed(1)) : 0,
      soilMoisture: item.soil_moisture_pct != null ? Number(item.soil_moisture_pct.toFixed(1)) : 0,
    };
  });

  return (
    <BentoCard
      colSpan={4}
      tag="GRAFIK TREN LAHAN"
      title="Riwayat Dinamika Air & Cuaca Lahan (Real-Time)"
      badge={
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-bold">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Update Otomatis</span>
        </div>
      }
    >
      <div className="h-[280px] w-full pt-4">
        {formattedData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={formattedData}>
              <CartesianGrid stroke="rgba(255, 255, 255, 0.05)" strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                stroke="#94A3B8"
                fontSize={11}
                tickLine={false}
              />
              <YAxis
                stroke="#94A3B8"
                fontSize={11}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#181A1D',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '16px',
                  fontSize: '12px',
                  color: '#FFFFFF',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.6)',
                }}
              />
              <Line
                type="monotone"
                dataKey="rainfall"
                name="Curah Hujan (mm)"
                stroke="#06B6D4"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="waterLevel"
                name="Tinggi Muka Air (cm)"
                stroke="#38BDF8"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="soilMoisture"
                name="Kelembapan Tanah (%)"
                stroke="#10B981"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-zinc-500 text-xs">
            Menunggu data telemetri masuk dari sensor lapangan...
          </div>
        )}
      </div>

      {/* Clear Legend for Farmers */}
      <div className="flex flex-wrap items-center justify-center gap-6 pt-3 text-xs border-t border-white/[0.05]">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#06B6D4]" />
          <span className="text-zinc-300 font-medium">Curah Hujan (mm)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#38BDF8]" />
          <span className="text-zinc-300 font-medium">Tinggi Air Saluran (cm)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#10B981]" />
          <span className="text-zinc-300 font-medium">Kelembapan Tanah (%)</span>
        </div>
      </div>
    </BentoCard>
  );
};
