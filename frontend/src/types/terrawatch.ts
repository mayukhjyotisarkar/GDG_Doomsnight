export type NavSection = 'home' | 'monitoring' | 'analysis' | 'alerts' | 'about';

export type MonitoringMode =
  | 'optical'
  | 'forest'
  | 'vegetation'
  | 'urbanization'
  | 'water'
  | 'climate';

export type DataProvenance = 'observed' | 'processed_estimate' | 'simulated_demo';

export interface StatMetric {
  label: string;
  value: string;
  subvalue: string;
  delta: string;
  trend: 'up' | 'down' | 'alert' | 'neutral';
  source: string;
  provenance: DataProvenance;
}

export interface GlobalStats {
  forest_coverage: StatMetric;
  vegetation_health: StatMetric;
  urban_expansion: StatMetric;
  active_alerts: StatMetric;
}

export interface HistoricalPoint {
  year: number;
  forest: number;
  ndvi: number;
  urban: number;
  water: number;
}

export interface MonitoredLocation {
  id: string;
  name: string;
  short_name: string;
  country: string;
  continent: string;
  lat: number;
  lon: number;
  biome: string;
  condition: 'CRITICAL' | 'WARNING' | 'WATCH' | 'STABLE';
  condition_summary: string;
  forest_cover_pct: number;
  forest_change_5yr_pct: number;
  ndvi: number;
  ndvi_change_yr: number;
  urban_growth_pct: number;
  water_change_pct: number;
  temp_anomaly_c: number;
  recent_changes: string[];
  data_source: string;
  provenance: DataProvenance;
  historical: HistoricalPoint[];
}

export interface EnvironmentalAlert {
  id: string;
  event: string;
  category: string;
  location: string;
  location_id: string | null;
  lat: number;
  lon: number;
  severity: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'ELEVATED';
  detection_date: string;
  source: string;
  provenance: DataProvenance;
  suggested_investigation: string;
  metric_badge: string;
  external_url?: string | null;
}

export interface TimeSeriesPoint {
  year: number;
  forest_m_ha: number;
  forest_pct: number;
  ndvi: number;
  urban_k_km2: number;
  water_index: number;
  temp_anomaly: number;
  provenance: DataProvenance;
}

export interface ComparisonHighlightZone {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface ComparisonScenario {
  id: string;
  location_id: string;
  title: string;
  region: string;
  category: string;
  lat: number;
  lon: number;
  bbox: [number, number, number, number];
  before_date: string;
  after_date: string;
  sensor: string;
  provenance: DataProvenance;
  before_image_url: string;
  after_image_url: string;
  metric_label: string;
  change_pct: number;
  area_affected_km2: number;
  ndvi_delta: number;
  summary: string;
  change_color: string;
  highlight_zones: ComparisonHighlightZone[];
}

export interface AIChartSeriesItem {
  name: string;
  value: number;
  secondary?: number;
  labelA?: string;
  labelB?: string;
}

export interface AIReport {
  report_id: string;
  generated_at: string;
  location_name: string;
  coordinates: string;
  biome: string;
  status: string;
  data_source: string;
  provenance: DataProvenance;
  executive_summary: string;
  key_metrics: Record<string, number>;
  observed_changes: string[];
  ecological_consequences: string[];
  recommended_actions: string[];
}

export interface AIAnalysisResponse {
  answer: string;
  highlights: Array<{
    label: string;
    value: string;
    trend: 'up' | 'down' | 'alert' | 'neutral';
  }>;
  chart_data: {
    type: 'bar' | 'line';
    title: string;
    unit: string;
    series: AIChartSeriesItem[];
  };
  referenced_locations: string[];
  report?: AIReport | null;
  provenance_note: string;
}
