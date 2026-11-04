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
import { Activity } from 'lucide-react';

interface TelemetryChartProps {
  data: TelemetryPayload[];
}

export const TelemetryChart: React.FC<TelemetryChartProps> = ({ data }) => {
  // Format data for chart
  const formattedData = data.map((item, index) => {
    let timeLabel = `-${data.length - index}s`;
    if (item.ts) {
      try {
        const d = new Date(item.ts);
        timeLabel = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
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
      tag="STREAM // LIVE WAVEFORM"
      title="Grafik Agroklimat Real-Time (60 Titik Terakhir)"
      badge={
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00F5FF]/10 border border-[#00F5FF]/30 text-[#00F5FF] text-[10px] font-mono uppercase font-bold tracking-wider">
          <Activity className="w-3.5 h-3.5 animate-pulse" />
          <span>ZERO-REFRESH WEBSOCKET</span>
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
                stroke="#71717A"
                fontSize={10}
                tickLine={false}
                fontFamily="Geist Mono, monospace"
              />
              <YAxis
                stroke="#71717A"
                fontSize={10}
                tickLine={false}
                fontFamily="Geist Mono, monospace"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A0A0A',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '12px',
                  fontFamily: 'Geist Mono, monospace',
                  fontSize: '11px',
                  color: '#FFFFFF',
                }}
              />
              <Line
                type="monotone"
                dataKey="rainfall"
                name="Curah Hujan (mm)"
                stroke="#00F5FF"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="waterLevel"
                name="Muka Air (cm)"
                stroke="#38BDF8"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="soilMoisture"
                name="Kelembapan Tanah (%)"
                stroke="#39D353"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-zinc-600 font-mono text-xs">
            Menunggu aliran data telemetri pertama...
          </div>
        )}
      </div>

      {/* Chart Legend */}
      <div className="flex flex-wrap items-center justify-center gap-6 pt-3 text-xs font-mono border-t border-white/5">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#00F5FF]" />
          <span className="text-zinc-400">Curah Hujan (mm)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
          <span className="text-zinc-400">Muka Air Saluran (cm)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#39D353]" />
          <span className="text-zinc-400">Kelembapan Tanah (%)</span>
        </div>
      </div>
    </BentoCard>
  );
};
