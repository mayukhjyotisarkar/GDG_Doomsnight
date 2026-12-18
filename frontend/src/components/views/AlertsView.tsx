import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Calendar,
  Crosshair,
  ExternalLink,
  Radio,
  Satellite,
  Search,
  ShieldAlert,
} from 'lucide-react';
import type { EnvironmentalAlert } from '../../types/terrawatch';
import { ProvenanceBadge } from '../layout/ProvenanceBadge';

interface AlertsViewProps {
  alerts: EnvironmentalAlert[];
  nasaEonetLive: boolean;
  onLocateAlertOnGlobe: (alert: EnvironmentalAlert) => void;
}

const SEVERITY_STYLES: Record<
  EnvironmentalAlert['severity'],
  { pill: string; ring: string; dot: string }
> = {
  CRITICAL: {
    pill: 'bg-rose-500/20 text-rose-300 border-rose-500/45',
    ring: 'border-rose-500/40',
    dot: 'bg-rose-500',
  },
  HIGH: {
    pill: 'bg-amber-500/20 text-amber-300 border-amber-400/45',
    ring: 'border-amber-400/35',
    dot: 'bg-amber-400',
  },
  MODERATE: {
    pill: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    ring: 'border-sky-400/30',
    dot: 'bg-sky-400',
  },
  ELEVATED: {
    pill: 'bg-[#00B879]/20 text-[#B7F36B] border-[#00B879]/40',
    ring: 'border-[#00B879]/30',
    dot: 'bg-[#00B879]',
  },
};

export function AlertsView({
  alerts,
  nasaEonetLive,
  onLocateAlertOnGlobe,
}: AlertsViewProps) {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>(['ALL']);
    alerts.forEach((a) => set.add(a.category));
    return Array.from(set);
  }, [alerts]);

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
      if (categoryFilter !== 'ALL' && a.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.event.toLowerCase().includes(q) ||
          a.location.toLowerCase().includes(q) ||
          a.source.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [alerts, severityFilter, categoryFilter, search]);

  const criticalCount = alerts.filter((a) => a.severity === 'CRITICAL').length;
  const highCount = alerts.filter((a) => a.severity === 'HIGH').length;
  const moderateCount = alerts.filter(
    (a) => a.severity === 'MODERATE' || a.severity === 'ELEVATED'
  ).length;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.4 }}
      className="relative z-10 mx-auto min-h-screen w-full max-w-7xl px-4 pt-20 pb-28 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-rose-400 uppercase">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            <span>
              {nasaEonetLive
                ? 'Live NASA EONET v3 + Copernicus Sentinel Anomaly Feed'
                : 'Multi-Sensor Environmental Anomaly Feed'}
            </span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F2F7F3] sm:text-4xl">
            Environmental Alert Centre
          </h1>
        </div>

        {/* Summary Counters */}
        <div className="flex flex-wrap gap-2.5">
          <div className="terra-glass rounded-2xl border-rose-500/35 px-4 py-2 text-center">
            <div className="font-display text-xl font-bold text-rose-400">{criticalCount}</div>
            <div className="text-[10px] tracking-wider text-[#B9E8D1]/70 uppercase">Critical</div>
          </div>
          <div className="terra-glass rounded-2xl border-amber-400/35 px-4 py-2 text-center">
            <div className="font-display text-xl font-bold text-amber-300">{highCount}</div>
            <div className="text-[10px] tracking-wider text-[#B9E8D1]/70 uppercase">High</div>
          </div>
          <div className="terra-glass rounded-2xl border-sky-400/35 px-4 py-2 text-center">
            <div className="font-display text-xl font-bold text-sky-300">{moderateCount}</div>
            <div className="text-[10px] tracking-wider text-[#B9E8D1]/70 uppercase">Moderate</div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="terra-glass mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'CRITICAL', 'HIGH', 'MODERATE'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold tracking-wider transition ${
                severityFilter === sev
                  ? 'bg-[#00B879] text-[#031812]'
                  : 'border border-[#00B879]/25 bg-[#031812]/70 text-[#B9E8D1] hover:border-[#00B879]/60'
              }`}
            >
              {sev}
            </button>
          ))}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter Alerts by Category"
            className="ml-1 rounded-xl border border-[#00B879]/35 bg-[#031812] px-3 py-1.5 text-xs font-semibold text-[#B9E8D1] focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#00B879]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter location, sensor, event..."
            className="w-full rounded-xl border border-[#00B879]/30 bg-[#02120D] py-1.5 pr-3 pl-8 text-xs text-[#F2F7F3] placeholder-[#B9E8D1]/45 focus:border-[#B7F36B] focus:outline-none"
          />
        </div>
      </div>

      {/* Alert Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((alert, idx) => {
          const style = SEVERITY_STYLES[alert.severity] ?? SEVERITY_STYLES.MODERATE;
          return (
            <motion.article
              key={alert.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.04, 0.3) }}
              className={`terra-glass-strong flex flex-col justify-between rounded-3xl border p-5 ${style.ring}`}
            >
              <div>
                {/* Top Row: Animated Severity Beacon + Category + Provenance */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span
                        className={`animate-pulse-ring absolute inline-flex h-full w-full rounded-full opacity-75 ${style.dot}`}
                      />
                      <span
                        className={`relative inline-flex h-3 w-3 rounded-full ${style.dot}`}
                      />
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider ${style.pill}`}
                    >
                      {alert.severity}
                    </span>
                    <span className="rounded-md bg-[#052E20] px-2 py-0.5 text-[10px] font-semibold text-[#B9E8D1]">
                      {alert.category}
                    </span>
                  </div>
                  <ProvenanceBadge provenance={alert.provenance} compact />
                </div>

                <h3 className="mt-3 font-display text-lg font-bold text-[#F2F7F3]">
                  {alert.event}
                </h3>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#B9E8D1]/85">
                  <span className="flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#00B879]" />
                    {alert.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#00B879]" />
                    {alert.detection_date}
                  </span>
                </div>

                {/* Satellite Source & Metric Badge */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#00B879]/20 bg-[#031812]/75 px-3 py-2 text-[11px]">
                  <span className="flex items-center gap-1.5 text-[#B9E8D1]">
                    <Satellite className="h-3.5 w-3.5 text-[#00B879]" />
                    {alert.source}
                  </span>
                  <span className="font-mono font-semibold text-[#B7F36B]">
                    {alert.metric_badge}
                  </span>
                </div>

                {/* Suggested Investigation */}
                <div className="mt-3 rounded-xl border border-[#00B879]/15 bg-[#052E20]/45 p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#B7F36B] uppercase">
                    <ShieldAlert className="h-3 w-3" />
                    Suggested Investigation
                  </div>
                  <p className="text-xs leading-relaxed text-[#F2F7F3]/85">
                    {alert.suggested_investigation}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                <span className="font-mono text-[10px] text-[#B9E8D1]/60">
                  {alert.lat.toFixed(2)}°, {alert.lon.toFixed(2)}°
                </span>

                <div className="flex items-center gap-2">
                  {alert.external_url && (
                    <a
                      href={alert.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 rounded-xl border border-[#00B879]/30 px-2.5 py-1.5 text-[11px] font-semibold text-[#B9E8D1] transition hover:border-[#B7F36B] hover:text-white"
                    >
                      <span>EONET API</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onLocateAlertOnGlobe(alert)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#00B879] px-3.5 py-1.5 text-[11px] font-bold text-[#031812] transition hover:bg-[#B7F36B]"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    LOCATE ON 3D GLOBE
                  </button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="terra-glass rounded-3xl p-10 text-center text-sm text-[#B9E8D1]">
          No alerts match your current severity or search filters.
        </div>
      )}
    </motion.section>
  );
}
