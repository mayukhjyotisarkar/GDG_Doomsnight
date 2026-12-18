import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Cpu,
  Database,
  Globe2,
  Layers,
  Satellite,
  ShieldCheck,
} from 'lucide-react';
import { ProvenanceBadge } from '../layout/ProvenanceBadge';

interface AboutViewProps {
  backendConnected: boolean;
  nasaEonetLive: boolean;
  monitoredCount: number;
}

export function AboutView({
  backendConnected,
  nasaEonetLive,
  monitoredCount,
}: AboutViewProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.4 }}
      className="relative z-10 mx-auto min-h-screen w-full max-w-6xl px-4 pt-20 pb-28 sm:px-6 lg:px-8"
    >
      {/* Mission Hero Block */}
      <div className="terra-glass-strong rounded-3xl p-6 sm:p-8">
        <div className="text-[11px] font-semibold tracking-[0.22em] text-[#00B879] uppercase">
          Planetary Digital Twin Architecture
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#F2F7F3] sm:text-4xl">
          TERRAWATCH — Explore Earth. Detect Change. Protect Tomorrow.
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#B9E8D1]/90 sm:text-base">
          TERRAWATCH unites real-time 3D WebGL Earth rendering, NASA EOSDIS satellite feeds,
          Copernicus Sentinel multi-spectral indicators, and AI geospatial synthesis into a single
          planetary monitoring experience designed to make Earth observation clear, verifiable, and
          actionable.
        </p>

        {/* Live Telemetry Health Strip */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#00B879]/30 bg-[#031812]/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B9E8D1]">
              <Cpu className="h-4 w-4 text-[#00B879]" />
              Python FastAPI Backend
            </div>
            <div className="mt-1.5 flex items-center gap-2 font-display text-sm font-bold text-[#F2F7F3]">
              <CheckCircle2
                className={`h-4 w-4 ${backendConnected ? 'text-[#B7F36B]' : 'text-amber-400'}`}
              />
              {backendConnected ? 'Connected & Operational' : 'Client Offline Fallback'}
            </div>
          </div>

          <div className="rounded-2xl border border-[#00B879]/30 bg-[#031812]/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B9E8D1]">
              <Satellite className="h-4 w-4 text-[#00B879]" />
              NASA EONET v3 Live Stream
            </div>
            <div className="mt-1.5 flex items-center gap-2 font-display text-sm font-bold text-[#F2F7F3]">
              <CheckCircle2
                className={`h-4 w-4 ${nasaEonetLive ? 'text-[#B7F36B]' : 'text-amber-400'}`}
              />
              {nasaEonetLive ? 'Live Satellite Events Active' : 'Cached Event Mode'}
            </div>
          </div>

          <div className="rounded-2xl border border-[#00B879]/30 bg-[#031812]/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B9E8D1]">
              <Globe2 className="h-4 w-4 text-[#00B879]" />
              Priority Monitored Biomes
            </div>
            <div className="mt-1.5 font-display text-sm font-bold text-[#B7F36B]">
              {monitoredCount} Global Regions · 6 Sensor Modes
            </div>
          </div>
        </div>
      </div>

      {/* Data Provenance & Transparency Matrix */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="terra-glass-strong rounded-3xl p-6">
          <div className="flex items-center gap-2 text-[#B7F36B]">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="font-display text-xl font-bold text-[#F2F7F3]">
              Data Transparency & Provenance
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#B9E8D1]/85">
            Every metric, chart, satellite comparison, and alert in TERRAWATCH is explicitly
            labeled so scientists, planners, and citizens can distinguish direct satellite
            observations from derived composites or modeled projections:
          </p>

          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-[#00B879]/30 bg-[#031812]/75 p-3.5">
              <ProvenanceBadge provenance="observed" />
              <p className="mt-2 text-xs text-[#F2F7F3]/85">
                Direct NASA GIBS Worldview WMS/WMTS imagery (MODIS Terra True Color & NDVI),
                live NASA EONET v3 natural event feeds, NASA Blue/Black Marble textures, FAO FRA
                baselines, and Landsat/ICESat-2 records.
              </p>
            </div>

            <div className="rounded-2xl border border-[#B7F36B]/30 bg-[#031812]/75 p-3.5">
              <ProvenanceBadge provenance="processed_estimate" />
              <p className="mt-2 text-xs text-[#F2F7F3]/85">
                Multi-sensor regional statistics synthesized from Copernicus Sentinel-1/2/3,
                Hansen Global Forest Change, Copernicus GHSL built-up footprints, and MODIS NDVI
                composites.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-400/30 bg-[#031812]/75 p-3.5">
              <ProvenanceBadge provenance="simulated_demo" />
              <p className="mt-2 text-xs text-[#F2F7F3]/85">
                Near-term 2026 forecast points, interactive 3D globe shader heatmaps, and
                synthetic offline satellite fallback canvases when external WMS feeds are
                unreachable.
              </p>
            </div>
          </div>
        </div>

        {/* Satellite & Geospatial Stack */}
        <div className="terra-glass-strong rounded-3xl p-6">
          <div className="flex items-center gap-2 text-[#00B879]">
            <Layers className="h-5 w-5" />
            <h2 className="font-display text-xl font-bold text-[#F2F7F3]">
              Satellite & Geospatial Integrations
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {[
              {
                name: 'NASA Earthdata GIBS & EONET v3',
                detail:
                  'Streams genuine historical MODIS Terra Corrected Reflectance & 8-day NDVI tiles directly into the 2D Leaflet Inspector and Before/After Comparison Slider, plus live open natural disaster telemetry.',
              },
              {
                name: 'Copernicus Sentinel Constellation (1 / 2 / 3)',
                detail:
                  'Informs cloud-penetrating SAR deforestation monitoring, 10m optical canopy loss detection, urban built-up tracking (GHSL), and sea/land surface thermal anomalies.',
              },
              {
                name: 'Google Earth Engine & FastAPI Pipeline',
                detail:
                  'Modular Python FastAPI geospatial backend designed to plug directly into Google Earth Engine service-account credentials or Sentinel Hub tokens when elevated cloud compute access is enabled.',
              },
              {
                name: 'Hardware-Optimized 3D WebGL + 2D Fallback',
                detail:
                  'Built with React Three Fiber, custom GLSL solar terminator & atmospheric Fresnel shaders, lazy-loaded Leaflet maps, and an automatic 2D orthographic fallback for non-WebGL devices.',
              },
            ].map((item) => (
              <div
                key={item.name}
                className="rounded-2xl border border-[#00B879]/20 bg-[#031812]/70 p-3.5"
              >
                <div className="flex items-center gap-2 font-display text-sm font-bold text-[#B7F36B]">
                  <Database className="h-3.5 w-3.5 text-[#00B879]" />
                  {item.name}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#B9E8D1]/85">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
