import { Cpu, Radio, Sparkles } from 'lucide-react';
import type { MonitoringMode, NavSection } from '../../types/terrawatch';

interface TopTelemetryBarProps {
  activeSection: NavSection;
  mode: MonitoringMode;
  nasaEonetLive: boolean;
  use2DFallback: boolean;
  onToggle2D: () => void;
  onOpenAI: () => void;
  onGoHome: () => void;
}

const MODE_LABELS: Record<MonitoringMode, string> = {
  optical: 'OPTICAL TRUE COLOR',
  forest: 'FOREST COVER & LOSS',
  vegetation: 'VEGETATION NDVI',
  urbanization: 'URBAN EXPANSION',
  water: 'HYDROLOGY & WATER',
  climate: 'CLIMATE ANOMALY',
};

export function TopTelemetryBar({
  activeSection,
  mode,
  nasaEonetLive,
  use2DFallback,
  onToggle2D,
  onOpenAI,
  onGoHome,
}: TopTelemetryBarProps) {
  return (
    <header className="pointer-events-none fixed top-0 right-0 left-0 z-30 flex items-center justify-between px-4 py-3 sm:px-6">
      {/* Compact Brand Pill (hidden on Home where full Hero Logo is prominent, visible elsewhere) */}
      <div className="pointer-events-auto flex items-center gap-3">
        {activeSection !== 'home' ? (
          <button
            type="button"
            onClick={onGoHome}
            className="terra-glass flex cursor-pointer items-center gap-2.5 rounded-full px-3.5 py-1.5 transition hover:border-[#00B879]/60"
          >
            <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
              <circle cx="16" cy="16" r="13" fill="none" stroke="#00B879" strokeWidth="1.8" />
              <ellipse cx="16" cy="16" rx="13" ry="5.5" fill="none" stroke="#B7F36B" strokeWidth="1.2" transform="rotate(-24 16 16)" />
              <circle cx="16" cy="16" r="3.2" fill="#B7F36B" />
            </svg>
            <span className="font-display text-sm font-bold tracking-[0.18em] text-[#F2F7F3]">
              TERRAWATCH
            </span>
          </button>
        ) : (
          <div className="terra-glass hidden items-center gap-2 rounded-full px-3 py-1 text-[11px] text-[#B9E8D1] sm:flex">
            <Radio className="h-3.5 w-3.5 animate-pulse text-[#00B879]" />
            <span className="tracking-wider uppercase">
              {nasaEonetLive ? 'NASA EONET v3 LIVE STREAM' : 'ORBITAL TELEMETRY READY'}
            </span>
          </div>
        )}

        {activeSection === 'monitoring' && (
          <div className="terra-glass hidden items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium tracking-wider text-[#B7F36B] md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B7F36B] shadow-[0_0_8px_#B7F36B]" />
            LAYER: {MODE_LABELS[mode]}
          </div>
        )}
      </div>

      {/* Right Utility Controls */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onToggle2D}
          className="terra-glass flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium tracking-wider text-[#B9E8D1] transition hover:border-[#00B879]/60 hover:text-white"
          title="Switch between hardware-accelerated 3D WebGL Earth and Low-Power 2D Fallback"
        >
          <Cpu className="h-3.5 w-3.5 text-[#00B879]" />
          <span>{use2DFallback ? '2D FALLBACK' : '3D WEBGL'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAI}
          className="terra-glow-border flex cursor-pointer items-center gap-1.5 rounded-full bg-[#052E20]/85 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#B7F36B] backdrop-blur-md transition hover:bg-[#00B879]/25 hover:text-white"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#B7F36B]" />
          <span>TERRA AI</span>
        </button>
      </div>
    </header>
  );
}
