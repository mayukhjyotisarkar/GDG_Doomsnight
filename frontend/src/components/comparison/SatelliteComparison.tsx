import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Crosshair,
  Eye,
  EyeOff,
  MoveHorizontal,
  Satellite,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { ComparisonScenario } from '../../types/terrawatch';
import { ProvenanceBadge } from '../layout/ProvenanceBadge';

interface SatelliteComparisonProps {
  scenarios: ComparisonScenario[];
  initialScenarioId?: string | null;
  onLocateOnGlobe: (locationId: string) => void;
}

/**
 * Generates deterministic high-detail procedural satellite canvas imagery
 * if live NASA GIBS WMS requests are blocked or offline, guaranteeing
 * the comparison slider always renders clear environmental change.
 */
function renderSyntheticSatellite(
  canvas: HTMLCanvasElement,
  scenario: ComparisonScenario,
  variant: 'before' | 'after'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Deterministic pseudo-random helper
  let seed = scenario.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 131;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (scenario.category === 'Water Loss') {
    // Arid steppe background
    ctx.fillStyle = '#5c5243';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = `rgba(${105 + rand() * 35}, ${92 + rand() * 30}, ${74 + rand() * 25}, 0.25)`;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 12 + rand() * 48, 0, Math.PI * 2);
      ctx.fill();
    }
    // Exposed salt flat crust in 'after'
    if (variant === 'after') {
      ctx.fillStyle = 'rgba(218, 224, 214, 0.78)';
      ctx.beginPath();
      ctx.ellipse(w * 0.54, h * 0.52, w * 0.24, h * 0.34, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    // Water lobes (large in before, severely contracted in after)
    ctx.fillStyle = variant === 'before' ? '#0e586e' : '#136b7c';
    ctx.beginPath();
    if (variant === 'before') {
      ctx.ellipse(w * 0.48, h * 0.52, w * 0.24, h * 0.35, 0.12, 0, Math.PI * 2);
    } else {
      ctx.ellipse(w * 0.33, h * 0.54, w * 0.075, h * 0.26, 0.1, 0, Math.PI * 2);
    }
    ctx.fill();
  } else if (scenario.category === 'Urbanization') {
    // Desert/delta base
    ctx.fillStyle = scenario.id.includes('cairo') ? '#877256' : '#2c4a3a';
    ctx.fillRect(0, 0, w, h);
    // River / Estuary ribbon
    ctx.strokeStyle = '#144457';
    ctx.lineWidth = 36;
    ctx.beginPath();
    ctx.moveTo(w * 0.38, 0);
    ctx.bezierCurveTo(w * 0.32, h * 0.35, w * 0.45, h * 0.65, w * 0.36, h);
    ctx.stroke();

    // Green agricultural corridor
    ctx.fillStyle = '#255c35';
    ctx.fillRect(w * 0.24, 0, w * 0.22, h * 0.48);

    // Urban blocks — much denser & wider in 'after'
    const blocks = variant === 'before' ? 140 : 480;
    const spread = variant === 'before' ? 0.22 : 0.42;
    for (let i = 0; i < blocks; i++) {
      const bx = w * 0.5 + (rand() - 0.42) * w * spread;
      const by = h * 0.5 + (rand() - 0.5) * h * spread * 1.4;
      ctx.fillStyle =
        variant === 'after' && rand() > 0.45
          ? 'rgba(218, 198, 178, 0.85)'
          : 'rgba(165, 160, 152, 0.72)';
      ctx.fillRect(bx, by, 6 + rand() * 16, 5 + rand() * 14);
    }
  } else {
    // Dense Tropical Rainforest canopy (Deforestation)
    ctx.fillStyle = '#0e3c24';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = `rgba(${10 + rand() * 24}, ${62 + rand() * 44}, ${32 + rand() * 24}, 0.55)`;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 10 + rand() * 34, 0, Math.PI * 2);
      ctx.fill();
    }
    // Winding river
    ctx.strokeStyle = '#384f48';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.25);
    ctx.bezierCurveTo(w * 0.35, h * 0.4, w * 0.65, h * 0.2, w, h * 0.62);
    ctx.stroke();

    // Fishbone logging roads & pasture clearings (minimal in before, extensive in after)
    const strips = variant === 'before' ? 5 : 26;
    for (let i = 0; i < strips; i++) {
      const rx = w * 0.18 + rand() * w * 0.62;
      const ry = h * 0.22 + rand() * h * 0.56;
      ctx.fillStyle = variant === 'before' ? 'rgba(138, 114, 78, 0.52)' : 'rgba(166, 126, 82, 0.85)';
      ctx.fillRect(rx, ry, 28 + rand() * 95, 8 + rand() * 22);
      if (variant === 'after') {
        ctx.fillStyle = 'rgba(196, 158, 104, 0.65)';
        ctx.fillRect(rx + 6, ry + 4, 18 + rand() * 52, 5 + rand() * 10);
      }
    }
  }
}

export function SatelliteComparison({
  scenarios,
  initialScenarioId,
  onLocateOnGlobe,
}: SatelliteComparisonProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialScenarioId || scenarios[0]?.id || ''
  );
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [showChangeMask, setShowChangeMask] = useState<boolean>(true);
  const [beforeFailed, setBeforeFailed] = useState<boolean>(false);
  const [afterFailed, setAfterFailed] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const beforeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const afterCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const scenario = scenarios.find((s) => s.id === selectedId) ?? scenarios[0];

  useEffect(() => {
    if (initialScenarioId && scenarios.some((s) => s.id === initialScenarioId)) {
      setSelectedId(initialScenarioId);
    }
  }, [initialScenarioId, scenarios]);

  useEffect(() => {
    setBeforeFailed(false);
    setAfterFailed(false);
  }, [selectedId]);

  useEffect(() => {
    if (scenario && beforeFailed && beforeCanvasRef.current) {
      renderSyntheticSatellite(beforeCanvasRef.current, scenario, 'before');
    }
  }, [scenario, beforeFailed]);

  useEffect(() => {
    if (scenario && afterFailed && afterCanvasRef.current) {
      renderSyntheticSatellite(afterCanvasRef.current, scenario, 'after');
    }
  }, [scenario, afterFailed]);

  if (!scenario) return null;

  const updateSliderFromClientX = (clientX: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(4, Math.min(96, pct)));
  };

  const isNegative = scenario.change_pct < 0;

  return (
    <div className="space-y-5">
      {/* Location Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {scenarios.map((sc) => {
            const active = sc.id === scenario.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedId(sc.id)}
                className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#B7F36B]/70 bg-[#00B879]/25 text-[#B7F36B] shadow-[0_0_20px_rgba(0,184,121,0.3)]'
                    : 'border-[#00B879]/25 bg-[#031812]/70 text-[#B9E8D1] hover:border-[#00B879]/60 hover:text-white'
                }`}
              >
                {sc.region}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowChangeMask((v) => !v)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              showChangeMask
                ? 'border-[#00B879]/60 bg-[#052E20] text-[#B7F36B]'
                : 'border-[#00B879]/25 bg-[#031812]/70 text-[#B9E8D1]'
            }`}
          >
            {showChangeMask ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            AI Change Overlay
          </button>

          <button
            type="button"
            onClick={() => onLocateOnGlobe(scenario.location_id)}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#00B879] px-3.5 py-2 text-xs font-bold text-[#031812] transition hover:bg-[#B7F36B]"
          >
            <Crosshair className="h-3.5 w-3.5" />
            LOCATE ON 3D GLOBE
          </button>
        </div>
      </div>

      {/* Main Split-Screen Draggable Satellite Viewport */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              setIsDragging(true);
              updateSliderFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!isDragging) return;
              updateSliderFromClientX(e.clientX);
            }}
            onPointerUp={() => setIsDragging(false)}
            onPointerLeave={() => setIsDragging(false)}
            className="terra-glow-border relative aspect-[16/10] w-full cursor-ew-resize overflow-hidden rounded-3xl bg-[#031812] select-none"
          >
            {/* AFTER IMAGE (Full width base layer) */}
            <div className="absolute inset-0">
              {!afterFailed ? (
                <img
                  src={scenario.after_image_url}
                  alt={`${scenario.title} — After (${scenario.after_date})`}
                  onError={() => setAfterFailed(true)}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              ) : (
                <canvas
                  ref={afterCanvasRef}
                  width={960}
                  height={600}
                  className="h-full w-full object-cover"
                />
              )}

              {/* Highlighted Deforested / Urbanized / Receded Zones on the AFTER side */}
              {showChangeMask && (
                <div className="pointer-events-none absolute inset-0">
                  {scenario.highlight_zones.map((zone, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      style={{
                        left: `${zone.x}%`,
                        top: `${zone.y}%`,
                        width: `${zone.w}%`,
                        height: `${zone.h}%`,
                        borderColor: scenario.change_color,
                        backgroundColor: `${scenario.change_color}26`,
                        boxShadow: `0 0 24px ${scenario.change_color}45`,
                      }}
                      className="absolute rounded-xl border-2 border-dashed"
                    >
                      <span
                        style={{ backgroundColor: scenario.change_color }}
                        className="absolute -top-5 left-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-[#031812] shadow"
                      >
                        {zone.label}
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* BEFORE IMAGE (Clipped dynamically by sliderPos) */}
            <div
              className="absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              {!beforeFailed ? (
                <img
                  src={scenario.before_image_url}
                  alt={`${scenario.title} — Before (${scenario.before_date})`}
                  onError={() => setBeforeFailed(true)}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              ) : (
                <canvas
                  ref={beforeCanvasRef}
                  width={960}
                  height={600}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            {/* Date Badges */}
            <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-xl border border-[#00B879]/45 bg-[#031812]/85 px-3 py-1.5 text-xs font-semibold text-[#F2F7F3] backdrop-blur-md">
              <Calendar className="h-3.5 w-3.5 text-[#00B879]" />
              <span>BEFORE: {scenario.before_date}</span>
            </div>

            <div className="pointer-events-none absolute top-4 right-4 flex items-center gap-2 rounded-xl border border-[#B7F36B]/45 bg-[#031812]/85 px-3 py-1.5 text-xs font-semibold text-[#B7F36B] backdrop-blur-md">
              <Calendar className="h-3.5 w-3.5 text-[#B7F36B]" />
              <span>AFTER: {scenario.after_date}</span>
            </div>

            {/* Vertical Glowing Divider Line & Handle */}
            <div
              style={{ left: `${sliderPos}%` }}
              className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 -translate-x-1/2 bg-gradient-to-b from-[#00B879] via-[#B7F36B] to-[#00B879] shadow-[0_0_20px_#B7F36B]"
            >
              <div className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#B7F36B] bg-[#031812]/90 text-[#B7F36B] shadow-[0_0_24px_rgba(183,243,107,0.75)]">
                <MoveHorizontal className="h-5 w-5" />
              </div>
            </div>

            {/* Accessible Keyboard Slider Overlay */}
            <input
              type="range"
              min={4}
              max={96}
              value={Math.round(sliderPos)}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              aria-label="Satellite Before and After Comparison Slider"
              className="sr-only"
            />

            {/* Bottom sensor bar */}
            <div className="pointer-events-none absolute right-4 bottom-3 left-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="rounded-lg bg-[#031812]/80 px-2.5 py-1 text-[#B9E8D1] backdrop-blur-md">
                <Satellite className="mr-1.5 inline h-3 w-3 text-[#00B879]" />
                {beforeFailed || afterFailed
                  ? 'Synthetic Multi-Spectral Fallback (NASA GIBS Offline)'
                  : scenario.sensor}
              </span>
              <span className="rounded-lg bg-[#031812]/80 px-2.5 py-1 font-mono text-[#B7F36B] backdrop-blur-md">
                SPLIT {Math.round(sliderPos)}% · DRAG TO COMPARE
              </span>
            </div>
          </div>
        </div>

        {/* Right Side Change Metrics Card */}
        <div className="terra-glass-strong flex flex-col justify-between rounded-3xl p-5 lg:col-span-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#00B879]/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#B7F36B] uppercase">
                {scenario.category}
              </span>
              <ProvenanceBadge
                provenance={beforeFailed || afterFailed ? 'simulated_demo' : scenario.provenance}
                compact
              />
            </div>

            <h3 className="mt-3 font-display text-xl leading-snug font-bold text-[#F2F7F3]">
              {scenario.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#B9E8D1]/85">{scenario.summary}</p>

            {/* Primary Change Metric */}
            <div className="mt-5 rounded-2xl border border-[#00B879]/30 bg-[#031812]/80 p-4">
              <div className="text-[11px] font-medium tracking-wider text-[#B9E8D1]/75 uppercase">
                {scenario.metric_label}
              </div>
              <div className="mt-1 flex items-center gap-2">
                {isNegative ? (
                  <TrendingDown className="h-6 w-6 text-rose-400" />
                ) : (
                  <TrendingUp className="h-6 w-6 text-amber-400" />
                )}
                <span
                  className={`font-display text-3xl font-bold ${
                    isNegative ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {scenario.change_pct > 0 ? '+' : ''}
                  {scenario.change_pct}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#052E20]">
                <div
                  style={{
                    width: `${Math.min(100, Math.abs(scenario.change_pct) * 1.25)}%`,
                    backgroundColor: scenario.change_color,
                  }}
                  className="h-full rounded-full"
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#00B879]/20 bg-[#031812]/70 p-3">
                <div className="text-[10px] text-[#B9E8D1]/70 uppercase">Area Impacted</div>
                <div className="mt-0.5 font-display text-lg font-bold text-[#F2F7F3]">
                  {scenario.area_affected_km2.toLocaleString()} km²
                </div>
              </div>
              <div className="rounded-xl border border-[#00B879]/20 bg-[#031812]/70 p-3">
                <div className="text-[10px] text-[#B9E8D1]/70 uppercase">NDVI Delta</div>
                <div className="mt-0.5 font-display text-lg font-bold text-amber-300">
                  {scenario.ndvi_delta > 0 ? '+' : ''}
                  {scenario.ndvi_delta.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-[#00B879]/20 pt-3 text-[11px] text-[#B9E8D1]/70">
            Coordinates: {scenario.lat.toFixed(2)}°, {scenario.lon.toFixed(2)}° · Multi-date orbital
            change detection across {scenario.before_date.slice(0, 4)}–{scenario.after_date.slice(0, 4)}.
          </div>
        </div>
      </div>
    </div>
  );
}
