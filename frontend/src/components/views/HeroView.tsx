import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  Compass,
  Leaf,
  Trees,
} from 'lucide-react';
import type { GlobalStats, NavSection } from '../../types/terrawatch';
import { ProvenanceBadge } from '../layout/ProvenanceBadge';

interface HeroViewProps {
  stats: GlobalStats;
  onNavigate: (section: NavSection) => void;
  onViewMonitoringData?: () => void;
}

export function HeroView({ stats, onNavigate, onViewMonitoringData }: HeroViewProps) {
  const statCards = [
    {
      key: 'forest',
      metric: stats.forest_coverage,
      icon: Trees,
      accent: 'text-[#00B879]',
      onClick: () => onNavigate('monitoring'),
    },
    {
      key: 'vegetation',
      metric: stats.vegetation_health,
      icon: Leaf,
      accent: 'text-[#B7F36B]',
      onClick: () => onNavigate('monitoring'),
    },
    {
      key: 'urban',
      metric: stats.urban_expansion,
      icon: Building2,
      accent: 'text-amber-400',
      onClick: () => onNavigate('analysis'),
    },
    {
      key: 'alerts',
      metric: stats.active_alerts,
      icon: AlertTriangle,
      accent: 'text-rose-400',
      onClick: () => onNavigate('alerts'),
    },
  ];

  return (
    <section className="pointer-events-none relative z-10 flex min-h-screen w-full flex-col justify-between px-5 pt-16 pb-24 sm:px-8 lg:flex-row lg:items-center lg:px-12">
      {/* LEFT SIDE — Brand Identity, Cinematic Heading & CTAs */}
      <motion.div
        initial={{ opacity: 0, x: -32 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -24 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto max-w-lg lg:max-w-md xl:max-w-lg"
      >
        {/* TERRAWATCH Logo */}
        <div className="mb-5 inline-flex items-center gap-3 rounded-2xl border border-[#00B879]/30 bg-[#031812]/70 px-3.5 py-2 backdrop-blur-md">
          <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
            <defs>
              <linearGradient id="twLogoGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#00B879" />
                <stop offset="100%" stopColor="#B7F36B" />
              </linearGradient>
            </defs>
            <circle cx="20" cy="20" r="16" fill="none" stroke="url(#twLogoGrad)" strokeWidth="2" />
            <ellipse
              cx="20"
              cy="20"
              rx="16"
              ry="6.5"
              fill="none"
              stroke="#B7F36B"
              strokeWidth="1.4"
              transform="rotate(-28 20 20)"
            />
            <ellipse
              cx="20"
              cy="20"
              rx="7"
              ry="16"
              fill="none"
              stroke="#00B879"
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
            <circle cx="20" cy="20" r="3.5" fill="#B7F36B" />
            <circle cx="32" cy="11" r="2.2" fill="#00B879" />
          </svg>
          <div>
            <div className="font-display text-lg font-bold tracking-[0.22em] text-[#F2F7F3]">
              TERRAWATCH
            </div>
            <div className="text-[10px] font-medium tracking-[0.16em] text-[#B9E8D1]/80 uppercase">
              Explore Earth · Detect Change · Protect Tomorrow
            </div>
          </div>
        </div>

        {/* Main Hero Heading */}
        <h1 className="font-display terra-text-glow text-4xl leading-[1.06] font-bold tracking-tight text-[#F2F7F3] sm:text-5xl xl:text-6xl">
          OUR PLANET.{' '}
          <span className="bg-gradient-to-r from-[#00B879] via-[#67E39C] to-[#B7F36B] bg-clip-text text-transparent">
            ONE LIVING SYSTEM.
          </span>
        </h1>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#B9E8D1]/90 sm:text-base">
          Observe environmental changes across Earth through satellite intelligence and
          AI-powered analysis.
        </p>

        {/* Primary Action Buttons */}
        <div className="mt-7 flex flex-wrap items-center gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('monitoring')}
            className="group flex cursor-pointer items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#00B879] to-[#B7F36B] px-6 py-3.5 font-display text-xs font-bold tracking-[0.14em] text-[#031812] uppercase shadow-[0_0_32px_rgba(0,184,121,0.5)] transition hover:scale-[1.02] hover:shadow-[0_0_44px_rgba(183,243,107,0.65)] active:scale-[0.99]"
          >
            <span>EXPLORE EARTH</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => (onViewMonitoringData ? onViewMonitoringData() : onNavigate('analysis'))}
            className="terra-glass flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3.5 font-display text-xs font-semibold tracking-[0.14em] text-[#F2F7F3] uppercase transition hover:border-[#B7F36B]/60 hover:bg-[#052E20]/85 hover:text-[#B7F36B]"
          >
            <BarChart3 className="h-4 w-4 text-[#00B879]" />
            <span>VIEW MONITORING DATA</span>
          </button>
        </div>

        {/* Interactive 3D Globe Hint */}
        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#00B879]/25 bg-[#031812]/60 px-3.5 py-1.5 text-[11px] text-[#B9E8D1]/80 backdrop-blur-md">
          <Compass className="h-3.5 w-3.5 text-[#00B879]" />
          <span>Drag the 3D Earth to rotate · Scroll or pinch to zoom · Click any glowing marker</span>
        </div>
      </motion.div>

      {/* RIGHT SIDE — Floating Planetary Environmental Telemetry */}
      <motion.div
        initial={{ opacity: 0, x: 32 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 24 }}
        transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-0 lg:w-80 lg:grid-cols-1 xl:w-[340px]"
      >
        {statCards.map(({ key, metric, icon: Icon, accent, onClick }, idx) => (
          <motion.button
            key={key}
            type="button"
            onClick={onClick}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 + idx * 0.08 }}
            whileHover={{ x: -4 }}
            className="terra-glass group flex cursor-pointer flex-col gap-1.5 rounded-2xl p-3.5 text-left transition hover:border-[#00B879]/55"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#052E20] ring-1 ring-[#00B879]/30">
                  <Icon className={`h-3.5 w-3.5 ${accent}`} />
                </div>
                <span className="text-[11px] font-medium tracking-wider text-[#B9E8D1] uppercase">
                  {metric.label}
                </span>
              </div>
              <ProvenanceBadge provenance={metric.provenance} compact />
            </div>

            <div className="mt-0.5 flex items-baseline justify-between">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-[#F2F7F3]">
                  {metric.value}
                </span>
                <span className="text-xs text-[#B9E8D1]/70">{metric.subvalue}</span>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  metric.trend === 'alert'
                    ? 'bg-rose-500/20 text-rose-300'
                    : metric.trend === 'down'
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'bg-[#00B879]/20 text-[#B7F36B]'
                }`}
              >
                {metric.delta}
              </span>
            </div>

            <div className="text-[10px] text-[#B9E8D1]/55">Source: {metric.source}</div>
          </motion.button>
        ))}
      </motion.div>
    </section>
  );
}
