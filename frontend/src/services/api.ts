import {
  FALLBACK_ALERTS,
  FALLBACK_COMPARISONS,
  FALLBACK_GLOBAL_STATS,
  FALLBACK_LOCATIONS,
  FALLBACK_TIMESERIES,
} from '../data/fallbackData';
import type {
  AIAnalysisResponse,
  AIReport,
  ComparisonScenario,
  EnvironmentalAlert,
  GlobalStats,
  MonitoredLocation,
  TimeSeriesPoint,
} from '../types/terrawatch';

const API_BASE = '/api';

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`API ${path} failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function getHealth(): Promise<{
  status: string;
  nasa_eonet_live: boolean;
  monitored_locations: number;
  backend_connected: boolean;
}> {
  try {
    const data = await fetchJson<{
      status: string;
      nasa_eonet_live: boolean;
      monitored_locations: number;
    }>('/health');
    return { ...data, backend_connected: true };
  } catch {
    return {
      status: 'offline-fallback',
      nasa_eonet_live: false,
      monitored_locations: FALLBACK_LOCATIONS.length,
      backend_connected: false,
    };
  }
}

export async function getOverview(): Promise<{
  stats: GlobalStats;
  nasa_eonet_live: boolean;
}> {
  try {
    return await fetchJson<{ stats: GlobalStats; nasa_eonet_live: boolean }>('/overview');
  } catch {
    return { stats: FALLBACK_GLOBAL_STATS, nasa_eonet_live: false };
  }
}

export async function getLocations(continent?: string): Promise<MonitoredLocation[]> {
  try {
    const qs = continent && continent !== 'All' ? `?continent=${encodeURIComponent(continent)}` : '';
    const data = await fetchJson<{ locations: MonitoredLocation[] }>(`/locations${qs}`);
    return data.locations;
  } catch {
    if (!continent || continent === 'All') return FALLBACK_LOCATIONS;
    return FALLBACK_LOCATIONS.filter((l) => l.continent.toLowerCase() === continent.toLowerCase());
  }
}

export async function getAlerts(): Promise<{
  alerts: EnvironmentalAlert[];
  nasa_eonet_live: boolean;
}> {
  try {
    return await fetchJson<{ alerts: EnvironmentalAlert[]; nasa_eonet_live: boolean }>('/alerts');
  } catch {
    return { alerts: FALLBACK_ALERTS, nasa_eonet_live: false };
  }
}

export async function getTimeSeries(
  startYear = 2000,
  endYear = 2026
): Promise<TimeSeriesPoint[]> {
  try {
    const data = await fetchJson<{ series: TimeSeriesPoint[] }>(
      `/timeseries?start_year=${startYear}&end_year=${endYear}`
    );
    return data.series;
  } catch {
    return FALLBACK_TIMESERIES.filter((d) => d.year >= startYear && d.year <= endYear);
  }
}

export async function getComparisons(): Promise<ComparisonScenario[]> {
  try {
    const data = await fetchJson<{ scenarios: ComparisonScenario[] }>('/comparisons');
    return data.scenarios;
  } catch {
    return FALLBACK_COMPARISONS;
  }
}

export async function queryAI(
  query: string,
  locationId?: string | null
): Promise<AIAnalysisResponse> {
  try {
    return await fetchJson<AIAnalysisResponse>('/ai/analyze', {
      method: 'POST',
      body: JSON.stringify({ query, location_id: locationId ?? null }),
    });
  } catch {
    // Graceful client-side intelligence fallback if backend is unavailable
    const worst = [...FALLBACK_LOCATIONS].sort(
      (a, b) => a.forest_change_5yr_pct - b.forest_change_5yr_pct
    );
    return {
      answer: `### Offline Intelligence Summary\n\nBackend API is currently unreachable; displaying cached geospatial synthesis for **"${query}"**.\n\n- **Top Forest Loss:** ${worst[0].short_name} (${worst[0].forest_change_5yr_pct}%)\n- **Peak Warming:** Greenland Ice Sheet (+2.85°C) & Siberian Taiga (+2.68°C)\n- **Severe Water Loss:** Aral Sea (-31.5% over 5 yrs)`,
      highlights: [
        { label: 'Global Forest', value: '30.8%', trend: 'down' },
        { label: 'Mean NDVI', value: '0.542', trend: 'down' },
        { label: 'Urban Growth', value: '+1.84%', trend: 'up' },
      ],
      chart_data: {
        type: 'bar',
        title: '5-Year Forest Canopy Change (%)',
        unit: '%',
        series: worst.slice(0, 5).map((l) => ({
          name: l.short_name,
          value: l.forest_change_5yr_pct,
        })),
      },
      referenced_locations: worst.slice(0, 3).map((l) => l.id),
      report: null,
      provenance_note: 'Cached processed satellite estimates (start FastAPI backend for live NASA EONET + full analysis).',
    };
  }
}

export async function getLocationReport(locationId: string): Promise<AIReport | null> {
  try {
    return await fetchJson<AIReport>(`/ai/report/${encodeURIComponent(locationId)}`);
  } catch {
    return null;
  }
}
