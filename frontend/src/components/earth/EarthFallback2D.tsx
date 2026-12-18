import { useEffect, useRef, useState } from 'react';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldLandData from 'world-atlas/land-110m.json';
import type { MonitoredLocation, MonitoringMode, NavSection } from '../../types/terrawatch';

interface EarthFallback2DProps {
  activeSection: NavSection;
  mode: MonitoringMode;
  locations: MonitoredLocation[];
  selectedLocationId: string | null;
  onSelectLocation: (loc: MonitoredLocation) => void;
}

const MODE_TINTS: Record<MonitoringMode, { ocean: string; land: string; glow: string }> = {
  optical: { ocean: '#04231C', land: '#0D4A35', glow: '#00B879' },
  forest: { ocean: '#031D16', land: '#0B5D3E', glow: '#00E08A' },
  vegetation: { ocean: '#041E17', land: '#2F6B2F', glow: '#B7F36B' },
  urbanization: { ocean: '#071418', land: '#1D2B28', glow: '#FF9838' },
  water: { ocean: '#05293B', land: '#0C343A', glow: '#38BDF8' },
  climate: { ocean: '#15121B', land: '#3C2324', glow: '#FB7185' },
};

/**
 * Interactive 2D Orthographic Globe fallback for devices without WebGL or in Low-Power Mode.
 * Supports drag-to-rotate longitude and clickable monitored markers.
 */
export function EarthFallback2D({
  activeSection,
  mode,
  locations,
  selectedLocationId,
  onSelectLocation,
}: EarthFallback2DProps) {
  const [centerLon, setCenterLon] = useState(-15);
  const [centerLat, setCenterLat] = useState(12);
  const dragRef = useRef<{ x: number; y: number; lon: number; lat: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isInteractive = activeSection === 'home' || activeSection === 'monitoring';

  // Gentle auto-spin on Home screen
  useEffect(() => {
    if (activeSection !== 'home') return;
    const id = window.setInterval(() => {
      setCenterLon((prev) => ((prev + 0.35 + 180) % 360) - 180);
    }, 50);
    return () => window.clearInterval(id);
  }, [activeSection]);

  // Focus selected location
  useEffect(() => {
    if (!selectedLocationId) return;
    const loc = locations.find((l) => l.id === selectedLocationId);
    if (loc) {
      setCenterLon(loc.lon);
      setCenterLat(loc.lat);
    }
  }, [selectedLocationId, locations]);

  // Render crisp orthographic canvas projection
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 640;
    const cx = size / 2;
    const cy = size / 2;
    const R = 250;
    const tint = MODE_TINTS[mode];

    ctx.clearRect(0, 0, size, size);

    // Outer atmospheric halo
    const halo = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.18);
    halo.addColorStop(0, `${tint.glow}38`);
    halo.addColorStop(0.6, `${tint.glow}14`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Globe sphere body
    const sphereGrad = ctx.createRadialGradient(cx - 70, cy - 70, 30, cx, cy, R);
    sphereGrad.addColorStop(0, tint.ocean);
    sphereGrad.addColorStop(1, '#020F0C');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `${tint.glow}66`;
    ctx.lineWidth = 2;
    ctx.stroke();

    const phi0 = (centerLat * Math.PI) / 180;
    const lam0 = (centerLon * Math.PI) / 180;

    const project = (lat: number, lon: number) => {
      const phi = (lat * Math.PI) / 180;
      const lam = (lon * Math.PI) / 180;
      const cosc =
        Math.sin(phi0) * Math.sin(phi) +
        Math.cos(phi0) * Math.cos(phi) * Math.cos(lam - lam0);
      if (cosc < 0) return null;
      const x = cx + R * Math.cos(phi) * Math.sin(lam - lam0);
      const y =
        cy -
        R *
          (Math.cos(phi0) * Math.sin(phi) -
            Math.sin(phi0) * Math.cos(phi) * Math.cos(lam - lam0));
      return { x, y };
    };

    // Draw continents clipped to sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 1, 0, Math.PI * 2);
    ctx.clip();

    // Subtle lat/lon graticule
    ctx.strokeStyle = `${tint.glow}18`;
    ctx.lineWidth = 1;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const pt = project(lat, lon);
        if (pt) {
          if (!started) {
            ctx.moveTo(pt.x, pt.y);
            started = true;
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    const topology = worldLandData as unknown as Topology<{ land: GeometryCollection }>;
    const landGeo = feature(topology, topology.objects.land);
    ctx.fillStyle = tint.land;
    ctx.strokeStyle = `${tint.glow}45`;
    ctx.lineWidth = 1;

    const drawRing = (ring: number[][]) => {
      ctx.beginPath();
      let visibleCount = 0;
      for (let i = 0; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        const pt = project(lat, lon);
        if (pt) {
          if (visibleCount === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
          visibleCount++;
        }
      }
      if (visibleCount > 2) {
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    };

    if (landGeo.type === 'FeatureCollection') {
      for (const feat of landGeo.features) {
        if (feat.geometry.type === 'Polygon') {
          (feat.geometry.coordinates as number[][][]).forEach(drawRing);
        } else if (feat.geometry.type === 'MultiPolygon') {
          (feat.geometry.coordinates as number[][][][]).forEach((poly) => poly.forEach(drawRing));
        }
      }
    }
    ctx.restore();
  }, [centerLat, centerLon, mode]);

  const projectMarker = (lat: number, lon: number) => {
    const phi0 = (centerLat * Math.PI) / 180;
    const lam0 = (centerLon * Math.PI) / 180;
    const phi = (lat * Math.PI) / 180;
    const lam = (lon * Math.PI) / 180;
    const cosc =
      Math.sin(phi0) * Math.sin(phi) +
      Math.cos(phi0) * Math.cos(phi) * Math.cos(lam - lam0);
    if (cosc < 0.05) return null;
    const xPct = 50 + (250 / 640) * 100 * Math.cos(phi) * Math.sin(lam - lam0);
    const yPct =
      50 -
      (250 / 640) *
        100 *
        (Math.cos(phi0) * Math.sin(phi) -
          Math.sin(phi0) * Math.cos(phi) * Math.cos(lam - lam0));
    return { xPct, yPct };
  };

  return (
    <div
      className="fixed inset-0 z-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,#062B1E_0%,#02100C_68%)] transition-opacity duration-700"
      style={{
        opacity: isInteractive ? 1 : 0.25,
        pointerEvents: isInteractive ? 'auto' : 'none',
      }}
      onPointerDown={(e) => {
        dragRef.current = { x: e.clientX, y: e.clientY, lon: centerLon, lat: centerLat };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        setCenterLon(dragRef.current.lon - dx * 0.35);
        setCenterLat(Math.max(-65, Math.min(65, dragRef.current.lat + dy * 0.25)));
      }}
      onPointerUp={() => {
        dragRef.current = null;
      }}
      onPointerLeave={() => {
        dragRef.current = null;
      }}
    >
      <div className="relative aspect-square w-[min(86vw,580px)] cursor-grab select-none active:cursor-grabbing">
        <canvas ref={canvasRef} width={640} height={640} className="h-full w-full" />
        {locations.map((loc) => {
          const pt = projectMarker(loc.lat, loc.lon);
          if (!pt) return null;
          const isSelected = loc.id === selectedLocationId;
          return (
            <button
              key={loc.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectLocation(loc);
              }}
              style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
              className="group absolute -translate-x-1/2 -translate-y-1/2"
              title={`${loc.short_name} (${loc.condition})`}
            >
              <span
                className={`block rounded-full transition-transform group-hover:scale-150 ${
                  isSelected
                    ? 'h-4 w-4 bg-white ring-4 ring-[#00B879]'
                    : loc.condition === 'CRITICAL'
                    ? 'h-3 w-3 bg-[#FF5252] shadow-[0_0_12px_#FF5252]'
                    : 'h-3 w-3 bg-[#B7F36B] shadow-[0_0_12px_#B7F36B]'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
