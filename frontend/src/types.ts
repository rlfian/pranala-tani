export type StatusLevel = 'NORMAL' | 'WASPADA' | 'SIAGA' | 'AWAS';

export type FusionConfidence = 'HIGH' | 'MEDIUM' | 'LOW_DEGRADED' | 'OFFLINE_SENSOR_ONLY';

export type ValidationStatus = 'PENDING' | 'VALIDATED' | 'DISMISSED';

export type ScenarioTag = 'normal' | 'hujan_ekstrem' | 'kering_berkepanjangan' | 'sensor_rusak';

export type RiskCategory = 'aman' | 'waspada' | 'kritis';

export interface TelemetryPayload {
  device_id: string;
  ts: string;
  temperature_c?: number | null;
  humidity_pct?: number | null;
  pressure_hpa?: number | null;
  rainfall_mm?: number | null;
  soil_moisture_pct?: number | null;
  water_level_cm?: number | null;
  battery_pct?: number | null;
  scenario_tag?: ScenarioTag | null;
  source: string;
}

export interface RiskFactor {
  faktor: string;
  nilai_terukur: number;
  ambang_batas: number;
  satuan: string;
  kontribusi_skor: number;
  kategori: RiskCategory;
  deskripsi: string;
}

export interface FusionResult {
  consensus_rainfall_mm?: number | null;
  consensus_temperature_c?: number | null;
  consensus_humidity_pct?: number | null;
  consensus_pressure_hpa?: number | null;
  sources_queried: string[];
  sources_active: number;
  rejected_outliers: string[];
  confidence: FusionConfidence;
  fused_at: string;
}

export interface HumanValidation {
  status: ValidationStatus;
  verified_by?: string | null;
  verified_at?: string | null;
  channel?: string | null;
  note?: string | null;
}

export interface RiskEvaluation {
  event_id: string;
  device_id: string;
  ts: string;
  status_level: StatusLevel;
  skor_risiko: number;
  penjelasan: RiskFactor[];
  fusion_metadata?: FusionResult | null;
  rekomendasi_tindakan: string;
  human_validation: HumanValidation;
}

export interface WSEvent {
  event_type: 'telemetry' | 'risk_update' | 'validation_update' | 'fusion_update';
  payload: any;
  ts: string;
}
