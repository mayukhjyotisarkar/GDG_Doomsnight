import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarRange, Filter } from 'lucide-react';
import type { MonitoredLocation, TimeSeriesPoint } from '../../types/terrawatch';
import { ProvenanceBadge } from '../layout/ProvenanceBadge';

interface EnvironmentalChartsProps {
  timeSeries: TimeSeriesPoint[];
  locations: MonitoredLocation[];
}

type DateRangeKey = 'all' | '2012' | '2018';

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(3, 24, 18, 0.96)',
  border: '1px solid rgba(0, 184, 121, 0.45)',
  borderRadius: '12px',
  fontSize: '12px',
  color: '#F2F7F3',
};

export function EnvironmentalCharts({ timeSeries, locations }: EnvironmentalChartsProps) {
  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [regionAId, setRegionAId] = useState<string>(locations[0]?.id ?? 'amazon-para');
  const [regionBId, setRegionBId] = useState<string>(locations[4]?.id ?? 'pearl-river-delta');

  const filteredSeries = useMemo(() => {
    const minYear = dateRange === 'all' ? 2000 : dateRange === '2012' ? 2012 : 2018;
    return timeSeries.filter((pt) => pt.year >= minYear);
  }, [timeSeries, dateRange]);

  const regionA = locations.find((l) => l.id === regionAId) ?? locations[0];
  const regionB = locations.find((l) => l.id === regionBId) ?? locations[1] ?? locations[0];

  const comparisonRadar = useMemo(() => {
    if (!regionA || !regionB) return [];
    return [
      {
        metric: 'Forest Cover',
        A: regionA.forest_cover_pct,
        B: regionB.forest_cover_pct,
      },
      {
        metric: 'NDVI ×100',
        A: Math.round(regionA.ndvi * 100),
        B: Math.round(regionB.ndvi * 100),
      },
      {
        metric: 'Urban Growth ×4',
        A: Math.min(100, Math.round(regionA.urban_growth_pct * 4)),
        B: Math.min(100, Math.round(regionB.urban_growth_pct * 4)),
      },
      {
        metric: 'Warming ×30',
        A: Math.min(100, Math.round(regionA.temp_anomaly_c * 30)),
        B: Math.min(100, Math.round(regionB.temp_anomaly_c * 30)),
      },
      {
        metric: 'Water Resilience',
        A: Math.max(5, Math.min(100, Math.round(100 + regionA.water_change_pct * 2))),
        B: Math.max(5, Math.min(100, Math.round(100 + regionB.water_change_pct * 2))),
      },
    ];
  }, [regionA, regionB]);

  return (
    <div className="space-y-5">
      {/* Interactive Date Filter Bar & Provenance Legend */}
      <div className="terra-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarRange className="h-4 w-4 text-[#00B879]" />
          <span className="text-xs font-semibold tracking-wider text-[#B9E8D1] uppercase">
            Observation Window:
          </span>
          {(
            [
              { id: 'all', label: '2000 – 2026 (Full)' },
              { id: '2012', label: '2012 – 2026 (Decade+)' },
              { id: '2018', label: '2018 – 2026 (Recent)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDateRange(opt.id)}
              className={`cursor-pointer rounded-xl px-3 py-1 text-xs font-semibold transition ${
                dateRange === opt.id
                  ? 'bg-[#00B879] text-[#031812]'
                  : 'border border-[#00B879]/25 bg-[#031812]/70 text-[#B9E8D1] hover:border-[#B7F36B]/50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <ProvenanceBadge provenance="observed" compact />
          <span className="text-[#B9E8D1]/60">2000–2022</span>
          <ProvenanceBadge provenance="processed_estimate" compact />
          <span className="text-[#B9E8D1]/60">2024–2025</span>
          <ProvenanceBadge provenance="simulated_demo" compact />
          <span className="text-[#B9E8D1]/60">2026</span>
        </div>
      </div>

      {/* 2x2 Global Trends Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 1. Global Forest Cover Trends */}
        <div className="terra-glass-strong rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#F2F7F3]">
                Global Forest-Cover Trends
              </h3>
              <p className="text-xs text-[#B9E8D1]/70">Total forest area (Million Hectares)</p>
            </div>
            <ProvenanceBadge provenance="observed" compact />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredSeries}>
                <defs>
                  <linearGradient id="forestAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00B879" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#00B879" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(0,184,121,0.1)" strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fill: '#B9E8D1', fontSize: 11 }} />
                <YAxis
                  domain={['dataMin - 15', 'dataMax + 15']}
                  tick={{ fill: '#B9E8D1', fontSize: 11 }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="forest_m_ha"
                  name="Forest Area (M ha)"
                  stroke="#00B879"
                  strokeWidth={2.5}
                  fill="url(#forestAreaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Vegetation Health (NDVI) Graph */}
        <div className="terra-glass-strong rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#F2F7F3]">
                Global Vegetation Health (NDVI)
              </h3>
              <p className="text-xs text-[#B9E8D1]/70">
                Composite land greenness index (0.0 – 1.0)
              </p>
            </div>
            <ProvenanceBadge provenance="processed_estimate" compact />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredSeries}>
                <CartesianGrid stroke="rgba(0,184,121,0.1)" strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fill: '#B9E8D1', fontSize: 11 }} />
                <YAxis domain={[0.52, 0.58]} tick={{ fill: '#B9E8D1', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="ndvi"
                  name="Global Mean NDVI"
                  stroke="#B7F36B"
                  strokeWidth={2.6}
                  dot={{ r: 3.5, fill: '#B7F36B' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Urban Expansion Over Time */}
        <div className="terra-glass-strong rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#F2F7F3]">
                Global Urban Expansion Over Time
              </h3>
              <p className="text-xs text-[#B9E8D1]/70">Impervious built-up area (Thousand km²)</p>
            </div>
            <ProvenanceBadge provenance="processed_estimate" compact />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredSeries}>
                <CartesianGrid stroke="rgba(0,184,121,0.1)" strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fill: '#B9E8D1', fontSize: 11 }} />
                <YAxis tick={{ fill: '#B9E8D1', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="urban_k_km2"
                  name="Built-Up Urban Area (k km²)"
                  fill="#FF9838"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Water-Body Area Changes & Thermal Anomaly */}
        <div className="terra-glass-strong rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#F2F7F3]">
                Water-Body Area Index & Surface Warming
              </h3>
              <p className="text-xs text-[#B9E8D1]/70">
                Monitored basin index (Year 2000 = 100) vs Temp Anomaly (°C)
              </p>
            </div>
            <ProvenanceBadge provenance="observed" compact />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredSeries}>
                <CartesianGrid stroke="rgba(0,184,121,0.1)" strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fill: '#B9E8D1', fontSize: 11 }} />
                <YAxis yAxisId="left" domain={[80, 102]} tick={{ fill: '#38BDF8', fontSize: 11 }} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0.4, 1.8]}
                  tick={{ fill: '#FB7185', fontSize: 11 }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="water_index"
                  name="Water Area Index"
                  stroke="#38BDF8"
                  strokeWidth={2.4}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="temp_anomaly"
                  name="Temp Anomaly (°C)"
                  stroke="#FB7185"
                  strokeWidth={2.2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5. Interactive Regional Environmental Comparison */}
      {regionA && regionB && (
        <div className="terra-glass-strong rounded-3xl p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#F2F7F3]">
                Regional Environmental Comparison
              </h3>
              <p className="text-xs text-[#B9E8D1]/75">
                Select any two monitored regions to benchmark canopy, NDVI, urban growth, warming & water resilience
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Filter className="h-4 w-4 text-[#00B879]" />
              <select
                value={regionA.id}
                onChange={(e) => setRegionAId(e.target.value)}
                aria-label="Compare Region A"
                className="rounded-xl border border-[#00B879]/40 bg-[#031812] px-3 py-1.5 text-xs font-semibold text-[#B7F36B] focus:outline-none"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.short_name} ({loc.country})
                  </option>
                ))}
              </select>
              <span className="text-xs font-bold text-[#B9E8D1]/60">VS</span>
              <select
                value={regionB.id}
                onChange={(e) => setRegionBId(e.target.value)}
                aria-label="Compare Region B"
                className="rounded-xl border border-sky-400/40 bg-[#031812] px-3 py-1.5 text-xs font-semibold text-sky-300 focus:outline-none"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.short_name} ({loc.country})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="h-72 lg:col-span-6">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={comparisonRadar}>
                  <PolarGrid stroke="rgba(0,184,121,0.22)" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: '#B9E8D1', fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Radar
                    name={regionA.short_name}
                    dataKey="A"
                    stroke="#B7F36B"
                    fill="#00B879"
                    fillOpacity={0.35}
                  />
                  <Radar
                    name={regionB.short_name}
                    dataKey="B"
                    stroke="#38BDF8"
                    fill="#38BDF8"
                    fillOpacity={0.28}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
              {[
                { loc: regionA, accent: 'border-[#B7F36B]/45', titleColor: 'text-[#B7F36B]' },
                { loc: regionB, accent: 'border-sky-400/45', titleColor: 'text-sky-300' },
              ].map(({ loc, accent, titleColor }) => (
                <div
                  key={loc.id}
                  className={`rounded-2xl border ${accent} bg-[#031812]/80 p-4`}
                >
                  <div className={`font-display text-sm font-bold ${titleColor}`}>
                    {loc.short_name}
                  </div>
                  <div className="text-[11px] text-[#B9E8D1]/70">
                    {loc.country} · {loc.biome}
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#B9E8D1]/75">Forest Cover</span>
                      <span className="font-semibold text-white">
                        {loc.forest_cover_pct}% ({loc.forest_change_5yr_pct > 0 ? '+' : ''}
                        {loc.forest_change_5yr_pct}%)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#B9E8D1]/75">Vegetation NDVI</span>
                      <span className="font-semibold text-[#B7F36B]">{loc.ndvi.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#B9E8D1]/75">Urban Expansion</span>
                      <span className="font-semibold text-amber-300">+{loc.urban_growth_pct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#B9E8D1]/75">Surface Water Shift</span>
                      <span className="font-semibold text-sky-300">
                        {loc.water_change_pct > 0 ? '+' : ''}
                        {loc.water_change_pct}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#B9E8D1]/75">Temp Anomaly</span>
                      <span className="font-semibold text-rose-300">+{loc.temp_anomaly_c}°C</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
