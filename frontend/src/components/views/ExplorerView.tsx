import { lazy, Suspense, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  Cloud,
  Droplets,
  Eye,
  GitCompare,
  Globe2,
  Leaf,
  Map as MapIcon,
  Orbit,
  Sliders,
  Sparkles,
  SunMoon,
  Thermometer,
  Trees,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonitoredLocation, MonitoringMode } from '../../types/terrawatch';
import { CONTINENT_CAMERA_PRESETS } from '../../utils/geo';
import { ProvenanceBadge } from '../layout/ProvenanceBadge';

const DetailedSatelliteMap = lazy(() =>
  import('../map/DetailedSatelliteMap').then((m) => ({ default: m.DetailedSatelliteMap }))
);

interface ExplorerViewProps {
  mode: MonitoringMode;
  onChangeMode: (mode: MonitoringMode) => void;
  overlayOpacity: number;
  onChangeOpacity: (v: number) => void;
  dayNightEnabled: boolean;
  onToggleDayNight: () => void;
  showClouds: boolean;
  onToggleClouds: () => void;
  showOrbits: boolean;
  onToggleOrbits: () => void;
  locations: MonitoredLocation[];
  selectedContinent: string;
  onSelectContinent: (continent: string) => void;
  selectedLocation: MonitoredLocation | null;
  onSelectLocation: (loc: MonitoredLocation | null) => void;
  onAskAIAboutLocation: (loc: MonitoredLocation) => void;
  onOpenComparisonForLocation: (loc: MonitoredLocation) => void;
}

const MODE_META: Array<{
  id: MonitoringMode;
  title: string;
  short: string;
  icon: typeof Trees;
  accent: string;
  description: string;
  legend: Array<{ color: string; label: string }>;
}> = [
  {
    id: 'optical',
    title: 'Optical Earth',
    short: 'NATURAL',
    icon: Eye,
    accent: '#00B879',
    description: 'NASA Blue Marble sunlit terrain with Black Marble night-side city lights.',
    legend: [
      { color: '#00B879', label: 'Active Monitoring Beacons' },
      { color: '#FACC15', label: 'Night-Side Urban Radiance' },
    ],
  },
  {
    id: 'forest',
    title: 'Forest Mode',
    short: 'FOREST',
    icon: Trees,
    accent: '#00E08A',
    description: 'Primary tropical & boreal forest canopy density with active deforestation loss zones.',
    legend: [
      { color: '#00D484', label: 'Dense Canopy Cover' },
      { color: '#FF3E3E', label: 'Active Deforestation Front' },
    ],
  },
  {
    id: 'vegetation',
    title: 'Vegetation Mode',
    short: 'NDVI',
    icon: Leaf,
    accent: '#B7F36B',
    description: 'Global NDVI photosynthetic vitality gradient from lush foliage to severe drought decline.',
    legend: [
      { color: '#00E08A', label: 'Healthy (>0.65)' },
      { color: '#FACC15', label: 'Stressed (0.3–0.5)' },
      { color: '#EF4444', label: 'Declining / Arid (<0.25)' },
    ],
  },
  {
    id: 'urbanization',
    title: 'Urbanization Mode',
    short: 'URBAN',
    icon: Building2,
    accent: '#FF9838',
    description: 'Glowing impervious megacity footprints, expanding urban corridors & UHI hotspots.',
    legend: [
      { color: '#FFF4C4', label: 'High-Density Core' },
      { color: '#FF7018', label: 'Expanding Urban Corridor' },
    ],
  },
  {
    id: 'water',
    title: 'Water Mode',
    short: 'WATER',
    icon: Droplets,
    accent: '#38BDF8',
    description: 'Major river systems, lakes, reservoirs, meltwater zones & shrinking inland basins.',
    legend: [
      { color: '#38E4FF', label: 'Rivers, Lakes & Deltas' },
      { color: '#F43F5E', label: 'Shrinking Water Basin' },
    ],
  },
  {
    id: 'climate',
    title: 'Climate Mode',
    short: 'CLIMATE',
    icon: Thermometer,
    accent: '#FB7185',
    description: 'Surface temperature anomalies, Arctic amplification zones & marine heatwave clusters.',
    legend: [
      { color: '#FF2D48', label: '+2.0°C to +3.0°C Anomaly' },
      { color: '#FB923C', label: '+1.0°C to +1.8°C Anomaly' },
      { color: '#38BDF8', label: 'Cooling / Neutral Pocket' },
    ],
  },
];

export function ExplorerView({
  mode,
  onChangeMode,
  overlayOpacity,
  onChangeOpacity,
  dayNightEnabled,
  onToggleDayNight,
  showClouds,
  onToggleClouds,
  showOrbits,
  onToggleOrbits,
  locations,
  selectedContinent,
  onSelectContinent,
  selectedLocation,
  onSelectLocation,
  onAskAIAboutLocation,
  onOpenComparisonForLocation,
}: ExplorerViewProps) {
  const [show2DMap, setShow2DMap] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  const activeMeta = MODE_META.find((m) => m.id === mode) ?? MODE_META[0];
  const filteredLocations =
    selectedContinent === 'All'
      ? locations
      : locations.filter((l) => l.continent === selectedContinent);

  return (
    <section className="pointer-events-none relative z-10 min-h-screen w-full px-3 pt-16 pb-24 sm:px-5">
      {/* TOP CENTER — Continent & Quick Region Jump Bar */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto mx-auto mb-3 flex max-w-4xl flex-wrap items-center justify-center gap-1.5"
      >
        <div className="terra-glass flex flex-wrap items-center justify-center gap-1 rounded-2xl p-1.5">
          {Object.keys(CONTINENT_CAMERA_PRESETS).map((cont) => {
            const active = selectedContinent === cont;
            return (
              <button
                key={cont}
                type="button"
                onClick={() => onSelectContinent(cont)}
                className={`cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-semibold tracking-wide transition ${
                  active
                    ? 'bg-[#00B879] text-[#031812] shadow-[0_0_16px_rgba(0,184,121,0.5)]'
                    : 'text-[#B9E8D1]/80 hover:bg-[#052E20] hover:text-white'
                }`}
              >
                {cont === 'All' ? 'All Continents' : cont}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* LEFT SIDE — Satellite Monitoring Mode Controls & Legend */}
      <motion.aside
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        className="pointer-events-auto fixed top-28 left-4 z-20 hidden w-[264px] flex-col gap-3 lg:flex"
      >
        <div className="terra-glass-strong rounded-2xl p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-3.5 w-3.5 text-[#00B879]" />
              <span className="font-display text-xs font-bold tracking-[0.14em] text-[#F2F7F3] uppercase">
                Satellite Modes
              </span>
            </div>
            <button
              type="button"
              onClick={() => setControlsCollapsed((v) => !v)}
              className="cursor-pointer text-[10px] text-[#B9E8D1]/70 hover:text-[#B7F36B]"
            >
              {controlsCollapsed ? 'EXPAND' : 'COMPACT'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {MODE_META.map((item) => {
              const Icon = item.icon;
              const isActive = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeMode(item.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                    isActive
                      ? 'border-[#00B879]/70 bg-[#052E20]/95 text-[#F2F7F3] shadow-[0_0_20px_rgba(0,184,121,0.28)]'
                      : 'border-transparent bg-[#031812]/55 text-[#B9E8D1]/80 hover:border-[#00B879]/30 hover:bg-[#052E20]/60 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: isActive ? `${item.accent}28` : 'rgba(5,46,32,0.7)',
                        color: item.accent,
                      }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold">{item.title}</span>
                  </div>
                  {isActive && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: item.accent,
                        boxShadow: `0 0 10px ${item.accent}`,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {!controlsCollapsed && (
            <>
              {/* Active Mode Legend */}
              <div className="mt-3 rounded-xl border border-[#00B879]/20 bg-[#031812]/70 p-2.5">
                <p className="text-[11px] leading-snug text-[#B9E8D1]/85">
                  {activeMeta.description}
                </p>
                <div className="mt-2 space-y-1">
                  {activeMeta.legend.map((entry) => (
                    <div key={entry.label} className="flex items-center gap-2 text-[10px] text-[#F2F7F3]/90">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span>{entry.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Layer Opacity & Orbital Visual Toggles */}
              <div className="mt-3 space-y-2.5 border-t border-[#00B879]/20 pt-2.5">
                {mode !== 'optical' && (
                  <div>
                    <div className="mb-1 flex justify-between text-[10px] text-[#B9E8D1]/80">
                      <span>LAYER INTENSITY</span>
                      <span className="font-mono text-[#B7F36B]">
                        {Math.round(overlayOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={overlayOpacity}
                      onChange={(e) => onChangeOpacity(parseFloat(e.target.value))}
                      aria-label="Satellite Layer Intensity"
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#052E20] accent-[#00B879]"
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleDayNight}
                    className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border py-1.5 text-[9px] font-semibold transition ${
                      dayNightEnabled
                        ? 'border-[#00B879]/50 bg-[#00B879]/15 text-[#B7F36B]'
                        : 'border-[#00B879]/15 bg-[#031812]/60 text-[#B9E8D1]/60'
                    }`}
                  >
                    <SunMoon className="h-3.5 w-3.5" />
                    DAY/NIGHT
                  </button>
                  <button
                    type="button"
                    onClick={onToggleClouds}
                    className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border py-1.5 text-[9px] font-semibold transition ${
                      showClouds
                        ? 'border-[#00B879]/50 bg-[#00B879]/15 text-[#B7F36B]'
                        : 'border-[#00B879]/15 bg-[#031812]/60 text-[#B9E8D1]/60'
                    }`}
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    CLOUDS
                  </button>
                  <button
                    type="button"
                    onClick={onToggleOrbits}
                    className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border py-1.5 text-[9px] font-semibold transition ${
                      showOrbits
                        ? 'border-[#00B879]/50 bg-[#00B879]/15 text-[#B7F36B]'
                        : 'border-[#00B879]/15 bg-[#031812]/60 text-[#B9E8D1]/60'
                    }`}
                  >
                    <Orbit className="h-3.5 w-3.5" />
                    SATELLITES
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Monitored Sites Quick Selector */}
        <div className="terra-glass max-h-48 overflow-y-auto rounded-2xl p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-[10px] font-bold tracking-[0.14em] text-[#B9E8D1] uppercase">
              Monitored Sites ({filteredLocations.length})
            </span>
          </div>
          <div className="space-y-1">
            {filteredLocations.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => onSelectLocation(loc)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] transition ${
                  selectedLocation?.id === loc.id
                    ? 'bg-[#00B879]/25 text-[#B7F36B] ring-1 ring-[#00B879]/50'
                    : 'text-[#F2F7F3]/85 hover:bg-[#052E20]/70'
                }`}
              >
                <span className="truncate font-medium">{loc.short_name}</span>
                <span
                  className={`ml-2 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                    loc.condition === 'CRITICAL'
                      ? 'bg-rose-500/20 text-rose-300'
                      : loc.condition === 'WARNING'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-[#00B879]/20 text-[#B7F36B]'
                  }`}
                >
                  {loc.condition}
                </span>
              </button>
            ))}
          </div>
        </div>
      </motion.aside>

      {/* MOBILE MODE SWITCHER & SITE SELECTOR BAR */}
      <div className="pointer-events-auto mx-auto mb-3 flex max-w-xl flex-col gap-2 lg:hidden">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {MODE_META.map((item) => {
            const Icon = item.icon;
            const isActive = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeMode(item.id)}
                className={`terra-glass flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                  isActive ? 'border-[#B7F36B] bg-[#052E20] text-[#B7F36B]' : 'text-[#B9E8D1]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.short}
              </button>
            );
          })}
        </div>
        <select
          value={selectedLocation?.id ?? ''}
          onChange={(e) => {
            const found = filteredLocations.find((l) => l.id === e.target.value) ?? null;
            onSelectLocation(found);
          }}
          aria-label="Jump to Monitored Location"
          className="terra-glass w-full rounded-xl px-3 py-2 text-xs font-semibold text-[#B9E8D1] focus:outline-none"
        >
          <option value="">Select a monitored location ({filteredLocations.length})...</option>
          {filteredLocations.map((loc) => (
            <option key={loc.id} value={loc.id} className="bg-[#031812] text-[#F2F7F3]">
              {loc.short_name} ({loc.country}) — {loc.condition}
            </option>
          ))}
        </select>
      </div>

      {/* RIGHT SIDE — Floating Selected Location Intelligence Panel */}
      <AnimatePresence>
        {selectedLocation && (
          <motion.aside
            key={selectedLocation.id}
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            className="pointer-events-auto fixed top-24 right-4 z-20 max-h-[calc(100vh-11rem)] w-[min(92vw,375px)] overflow-y-auto rounded-3xl terra-glass-strong p-4 sm:p-5"
          >
            {/* Panel Header */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider ${
                      selectedLocation.condition === 'CRITICAL'
                        ? 'bg-rose-500/25 text-rose-300 ring-1 ring-rose-500/40'
                        : selectedLocation.condition === 'WARNING'
                        ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                        : 'bg-[#00B879]/20 text-[#B7F36B] ring-1 ring-[#00B879]/40'
                    }`}
                  >
                    {selectedLocation.condition}
                  </span>
                  <ProvenanceBadge provenance={selectedLocation.provenance} compact />
                </div>
                <h2 className="mt-2 font-display text-lg leading-tight font-bold text-[#F2F7F3]">
                  {selectedLocation.name}
                </h2>
                <p className="mt-0.5 text-[11px] text-[#B9E8D1]/80">
                  {selectedLocation.country} · {selectedLocation.continent} ·{' '}
                  {selectedLocation.lat.toFixed(2)}°, {selectedLocation.lon.toFixed(2)}°
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectLocation(null)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#00B879]/30 bg-[#031812]/70 text-[#B9E8D1] hover:border-[#B7F36B] hover:text-white"
                aria-label="Close Location Panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#F2F7F3]/90">
              {selectedLocation.condition_summary}
            </p>

            {/* Key Environmental Indicators Grid */}
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-[#00B879]/20 bg-[#031812]/70 p-2.5">
                <div className="text-[10px] text-[#B9E8D1]/70 uppercase">Forest Cover</div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-display text-lg font-bold text-[#F2F7F3]">
                    {selectedLocation.forest_cover_pct}%
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      selectedLocation.forest_change_5yr_pct < 0
                        ? 'text-rose-400'
                        : 'text-[#B7F36B]'
                    }`}
                  >
                    {selectedLocation.forest_change_5yr_pct > 0 ? '+' : ''}
                    {selectedLocation.forest_change_5yr_pct}% (5y)
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#00B879]/20 bg-[#031812]/70 p-2.5">
                <div className="text-[10px] text-[#B9E8D1]/70 uppercase">Vegetation NDVI</div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-display text-lg font-bold text-[#B7F36B]">
                    {selectedLocation.ndvi.toFixed(2)}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      selectedLocation.ndvi_change_yr < 0 ? 'text-amber-300' : 'text-[#00B879]'
                    }`}
                  >
                    {selectedLocation.ndvi_change_yr > 0 ? '+' : ''}
                    {selectedLocation.ndvi_change_yr.toFixed(3)}/yr
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#00B879]/20 bg-[#031812]/70 p-2.5">
                <div className="text-[10px] text-[#B9E8D1]/70 uppercase">Urban Growth</div>
                <div className="mt-0.5 font-display text-base font-bold text-amber-300">
                  +{selectedLocation.urban_growth_pct}%
                </div>
              </div>

              <div className="rounded-xl border border-[#00B879]/20 bg-[#031812]/70 p-2.5">
                <div className="text-[10px] text-[#B9E8D1]/70 uppercase">Water & Temp</div>
                <div className="mt-0.5 flex items-center gap-2 font-display text-sm font-bold">
                  <span
                    className={
                      selectedLocation.water_change_pct < 0 ? 'text-rose-300' : 'text-sky-300'
                    }
                  >
                    {selectedLocation.water_change_pct > 0 ? '+' : ''}
                    {selectedLocation.water_change_pct}%
                  </span>
                  <span className="text-[#B9E8D1]/40">|</span>
                  <span className="text-orange-300">+{selectedLocation.temp_anomaly_c}°C</span>
                </div>
              </div>
            </div>

            {/* Historical Sparkline Chart */}
            <div className="mt-3.5 rounded-xl border border-[#00B879]/20 bg-[#031812]/70 p-3">
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold tracking-wider text-[#B9E8D1] uppercase">
                <span>Historical Trajectory (2018–2026)</span>
                <span className="text-[#00B879]">Forest % & Water Idx</span>
              </div>
              <div className="h-28 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={selectedLocation.historical}>
                    <defs>
                      <linearGradient id="locForestGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00B879" stopOpacity={0.5} />
                        <stop offset="95%" stopColor="#00B879" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="year"
                      tick={{ fill: '#B9E8D1', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#031812',
                        border: '1px solid rgba(0,184,121,0.4)',
                        borderRadius: '10px',
                        fontSize: '11px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="forest"
                      name="Forest %"
                      stroke="#00B879"
                      strokeWidth={2}
                      fill="url(#locForestGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="water"
                      name="Water Index"
                      stroke="#38BDF8"
                      strokeWidth={1.6}
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Satellite Changes */}
            <div className="mt-3.5">
              <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-[#B7F36B] uppercase">
                Recent Satellite Observations
              </div>
              <ul className="space-y-1.5">
                {selectedLocation.recent_changes.map((change, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-[11px] leading-snug text-[#F2F7F3]/85"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00B879]" />
                    <span>{change}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-3 text-[10px] text-[#B9E8D1]/60">
              Source: {selectedLocation.data_source}
            </div>

            {/* Action Buttons */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setShow2DMap(true)}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00B879] px-3 py-2 text-[11px] font-bold text-[#031812] transition hover:bg-[#B7F36B]"
              >
                <MapIcon className="h-3.5 w-3.5" />
                2D SATELLITE MAP
              </button>
              <button
                type="button"
                onClick={() => onAskAIAboutLocation(selectedLocation)}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#B7F36B]/45 bg-[#052E20]/85 px-3 py-2 text-[11px] font-bold text-[#B7F36B] transition hover:bg-[#00B879]/25 hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI ANALYSIS
              </button>
              <button
                type="button"
                onClick={() => onOpenComparisonForLocation(selectedLocation)}
                className="col-span-full flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#00B879]/30 bg-[#031812]/80 px-3 py-2 text-[11px] font-semibold text-[#B9E8D1] transition hover:border-[#00B879] hover:text-white"
              >
                <GitCompare className="h-3.5 w-3.5 text-[#00B879]" />
                BEFORE & AFTER SATELLITE COMPARISON
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Hint when no marker is selected yet */}
      {!selectedLocation && (
        <div className="pointer-events-none fixed right-5 bottom-24 hidden items-center gap-2 rounded-full border border-[#00B879]/30 bg-[#031812]/75 px-4 py-2 text-xs text-[#B9E8D1] backdrop-blur-md lg:flex">
          <Globe2 className="h-4 w-4 text-[#00B879]" />
          <span>Click any glowing beacon on the 3D Earth to inspect regional satellite telemetry</span>
        </div>
      )}

      {/* Lazy-Loaded 2D Leaflet + NASA GIBS Inspector Modal */}
      {show2DMap && selectedLocation && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031812]/80 text-sm text-[#B7F36B]">
              Loading NASA GIBS Satellite Map…
            </div>
          }
        >
          <DetailedSatelliteMap
            location={selectedLocation}
            allLocations={locations}
            onSelectLocation={(loc) => onSelectLocation(loc)}
            onClose={() => setShow2DMap(false)}
          />
        </Suspense>
      )}
    </section>
  );
}
