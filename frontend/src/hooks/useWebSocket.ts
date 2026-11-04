import { useEffect, useRef, useState, useCallback } from 'react';
import { FusionResult, RiskEvaluation, TelemetryPayload, WSEvent } from '../types';

interface UseWebSocketReturn {
  isConnected: boolean;
  telemetryHistory: TelemetryPayload[];
  latestRisk: RiskEvaluation | null;
  latestFusion: FusionResult | null;
  latestTelemetry: TelemetryPayload | null;
}

export function useWebSocket(): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPayload[]>([]);
  const [latestRisk, setLatestRisk] = useState<RiskEvaluation | null>(null);
  const [latestFusion, setLatestFusion] = useState<FusionResult | null>(null);
  const [latestTelemetry, setLatestTelemetry] = useState<TelemetryPayload | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const retryCountRef = useRef<number>(0);

  // Initial fetch via HTTP REST API
  const fetchInitialData = useCallback(async () => {
    try {
      const [telRes, riskRes, fusionRes] = await Promise.allSettled([
        fetch('/api/v1/telemetry/latest?limit=50').then((r) => (r.ok ? r.json() : [])),
        fetch('/api/v1/risk/latest?limit=1').then((r) => (r.ok ? r.json() : [])),
        fetch('/api/v1/fusion/latest').then((r) => (r.ok ? r.json() : null)),
      ]);

      if (telRes.status === 'fulfilled' && Array.isArray(telRes.value) && telRes.value.length > 0) {
        setTelemetryHistory(telRes.value);
        setLatestTelemetry(telRes.value[telRes.value.length - 1]);
      }

      if (riskRes.status === 'fulfilled' && Array.isArray(riskRes.value) && riskRes.value.length > 0) {
        setLatestRisk(riskRes.value[0]);
      }

      if (fusionRes.status === 'fulfilled' && fusionRes.value) {
        setLatestFusion(fusionRes.value);
      }
    } catch {
      // Ingress might not be active yet; proceed cleanly
    }
  }, []);

  const connect = useCallback(() => {
    if (socketRef.current && (socketRef.current.readyState === WebSocket.OPEN || socketRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // Use current host if on port 3000 (proxied) or direct port 8000
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws/cockpit`;

    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      retryCountRef.current = 0;
      // Send ping periodically
      const pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send('ping');
        } else {
          clearInterval(pingInterval);
        }
      }, 15000);
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        if (event.data === 'pong') return;
        const msg: WSEvent = JSON.parse(event.data);

        if (msg.event_type === 'telemetry') {
          const reading: TelemetryPayload = msg.payload;
          setLatestTelemetry(reading);
          setTelemetryHistory((prev) => {
            const next = [...prev, reading];
            return next.length > 60 ? next.slice(next.length - 60) : next;
          });
        } else if (msg.event_type === 'risk_update') {
          const risk: RiskEvaluation = msg.payload;
          setLatestRisk(risk);
        } else if (msg.event_type === 'fusion_update') {
          const fusion: FusionResult = msg.payload;
          setLatestFusion(fusion);
        } else if (msg.event_type === 'validation_update') {
          const val = msg.payload;
          setLatestRisk((prev) => {
            if (!prev || prev.event_id !== val.event_id) return prev;
            return {
              ...prev,
              human_validation: {
                status: val.status,
                verified_by: val.verified_by,
                verified_at: val.verified_at,
                channel: 'telegram',
                note: val.note || null,
              },
            };
          });
        }
      } catch {
        // Drop unparseable frame silently
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      socketRef.current = null;
      // Exponential backoff reconnect: 1s, 2s, 4s, capped at 10s
      const delay = Math.min(1000 * Math.pow(2, retryCountRef.current), 10000);
      retryCountRef.current += 1;
      reconnectTimeoutRef.current = window.setTimeout(() => {
        connect();
      }, delay);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    fetchInitialData();
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [connect, fetchInitialData]);

  return {
    isConnected,
    telemetryHistory,
    latestRisk,
    latestFusion,
    latestTelemetry,
  };
}
