import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldLandData from 'world-atlas/land-110m.json';
import type { MonitoringMode } from '../../types/terrawatch';

const WIDTH = 2048;
const HEIGHT = 1024;

// Cache generated CanvasTextures so switching monitoring modes is instantaneous
const textureCache = new Map<MonitoringMode, THREE.CanvasTexture>();

function lonToX(lon: number): number {
  return ((lon + 180) / 360) * WIDTH;
}

function latToY(lat: number): number {
  return ((90 - lat) / 180) * HEIGHT;
}

/**
 * Draws the Natural Earth land polygon path onto the 2D canvas so land-only
 * environmental layers clip cleanly to real continents with zero ocean bleed.
 */
function buildLandClipPath(ctx: CanvasRenderingContext2D): void {
  const topology = worldLandData as unknown as Topology<{ land: GeometryCollection }>;
  const landGeo = feature(topology, topology.objects.land);

  ctx.beginPath();
  const drawRings = (rings: number[][][]) => {
    for (const ring of rings) {
      if (!ring.length) continue;
      for (let i = 0; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        const x = lonToX(lon);
        const y = latToY(lat);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
  };

  if (landGeo.type === 'FeatureCollection') {
    for (const feat of landGeo.features) {
      const geom = feat.geometry;
      if (geom.type === 'Polygon') {
        drawRings(geom.coordinates as number[][][]);
      } else if (geom.type === 'MultiPolygon') {
        for (const poly of geom.coordinates as number[][][][]) {
          drawRings(poly);
        }
      }
    }
  }
}

function drawRadialHotspot(
  ctx: CanvasRenderingContext2D,
  lat: number,
  lon: number,
  radiusPx: number,
  innerColor: string,
  midColor: string,
  outerColor = 'rgba(0,0,0,0)'
): void {
  const cx = lonToX(lon);
  const cy = latToY(lat);
  const drawAt = (x: number) => {
    const grad = ctx.createRadialGradient(x, cy, 0, x, cy, radiusPx);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.55, midColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, cy, radiusPx, 0, Math.PI * 2);
    ctx.fill();
  };
  drawAt(cx);
  // Seamless wrap around antimeridian
  if (cx - radiusPx < 0) drawAt(cx + WIDTH);
  if (cx + radiusPx > WIDTH) drawAt(cx - WIDTH);
}

function drawPolygonGlow(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  fill: string,
  stroke?: string,
  lineWidth = 4
): void {
  if (!points.length) return;
  ctx.beginPath();
  points.forEach(([lat, lon], idx) => {
    const x = lonToX(lon);
    const y = latToY(lat);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function getModeOverlayTexture(mode: MonitoringMode): THREE.CanvasTexture {
  const cached = textureCache.get(mode);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  if (mode === 'forest') {
    ctx.save();
    buildLandClipPath(ctx);
    ctx.clip();

    // Major global forest biomes (emerald & neon lime canopy layers)
    const forestZones: Array<[number, number, number, number]> = [
      // Amazon Basin
      [-4, -63, 210, 0.92],
      [-8, -55, 165, 0.85],
      // Congo Basin
      [0, 21, 145, 0.92],
      [4, 14, 95, 0.78],
      // Southeast Asia & Borneo / Sumatra / New Guinea
      [0, 114, 115, 0.88],
      [-5, 140, 105, 0.84],
      [16, 102, 110, 0.74],
      // Boreal Taiga — Canada & Alaska
      [56, -108, 220, 0.8],
      [52, -74, 150, 0.78],
      [62, -145, 115, 0.72],
      // Boreal Taiga — Scandinavia & Siberia
      [62, 22, 115, 0.76],
      [61, 65, 195, 0.78],
      [61, 106, 215, 0.82],
      [59, 134, 170, 0.76],
      // Temperate forests (Eastern US, Central Europe, East Asia, Eastern Australia)
      [38, -81, 125, 0.7],
      [48, 12, 115, 0.65],
      [30, 113, 120, 0.68],
      [-28, 150, 85, 0.66],
    ];

    for (const [lat, lon, r, alpha] of forestZones) {
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r,
        `rgba(0, 212, 132, ${alpha})`,
        `rgba(5, 148, 92, ${alpha * 0.55})`
      );
    }

    // Active Deforestation Fronts (glowing crimson-amber alerts where forest cover decreased)
    const deforestationHotspots: Array<[number, number, number]> = [
      [-9.5, -62.0, 74], // Rondônia Arc of Deforestation
      [-6.2, -53.5, 82], // Pará Brazil
      [-17.8, -58.0, 62], // Gran Chaco / Pantanal edge
      [-1.5, 113.9, 64], // Central Kalimantan Borneo
      [0.8, 101.8, 52], // Sumatra Riau
      [-1.2, 23.0, 58], // DR Congo logging corridors
      [63.5, 128.0, 76], // Siberian boreal wildfire scars
      [15.5, -86.5, 42], // Central America
      [-19.0, 46.5, 45], // Madagascar eastern forest
    ];

    for (const [lat, lon, r] of deforestationHotspots) {
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r,
        'rgba(255, 62, 62, 0.95)',
        'rgba(255, 124, 48, 0.62)'
      );
    }
    ctx.restore();
  } else if (mode === 'vegetation') {
    // NDVI Vegetation Health Gradient: Green (high) -> Yellow (moderate/stressed) -> Red (severe decline/arid)
    ctx.save();
    buildLandClipPath(ctx);
    ctx.clip();

    // Base temperate/savanna yellow-green NDVI wash
    ctx.fillStyle = 'rgba(186, 218, 85, 0.42)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // High NDVI healthy zones (lush emerald + neon lime)
    const highNdvi: Array<[number, number, number]> = [
      [-3, -65, 220],
      [0, 20, 155],
      [0, 115, 140],
      [-4, 140, 120],
      [51, 14, 145],
      [42, -80, 155],
      [25, 110, 145],
      [58, 85, 200],
      [54, -104, 190],
      [-37, 175, 70],
    ];
    for (const [lat, lon, r] of highNdvi) {
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r,
        'rgba(0, 224, 138, 0.92)',
        'rgba(183, 243, 107, 0.65)'
      );
    }

    // Moderate / Stressed NDVI (golden yellow / amber)
    const stressedNdvi: Array<[number, number, number]> = [
      [36, -110, 145],
      [13, 14, 130], // Sahel
      [-20, 24, 125], // Southern Africa
      [24, 78, 120], // Central India
      [46, 65, 150], // Central Asian Steppe
      [-24, 134, 155], // Australian interior
      [-18, -57, 90], // Pantanal drought
    ];
    for (const [lat, lon, r] of stressedNdvi) {
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r,
        'rgba(250, 204, 21, 0.88)',
        'rgba(245, 158, 11, 0.55)'
      );
    }

    // Severe NDVI Decline / Bare / Critical Stress (vivid red-crimson)
    const criticalNdvi: Array<[number, number, number]> = [
      [23, 12, 230], // Sahara
      [23, 45, 155], // Arabian Peninsula
      [42, 85, 135], // Taklamakan / Gobi
      [45, 59.5, 85], // Aral Sea basin
      [-23, -69, 80], // Atacama
      [-25, 132, 110], // Outback core
      [-9, -56, 72], // Amazon dry anomaly
      [-17.8, -57.1, 66], // Pantanal NDVI collapse
      [13.1, 14.1, 70], // Lake Chad Sahel
    ];
    for (const [lat, lon, r] of criticalNdvi) {
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r,
        'rgba(239, 68, 68, 0.92)',
        'rgba(249, 115, 22, 0.58)'
      );
    }

    ctx.restore();
  } else if (mode === 'urbanization') {
    // Glowing incandescent orange/amber urban corridors & megacity expansion pulses
    ctx.save();
    buildLandClipPath(ctx);
    ctx.clip();

    // Subtle dark land tint so urban glow stands out dramatically
    ctx.fillStyle = 'rgba(10, 16, 22, 0.35)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const urbanCorridors: Array<[number, number, number, number]> = [
      // Pearl River Delta & East China Coast
      [22.8, 113.5, 95, 1.0],
      [31.2, 121.4, 105, 0.96],
      [39.9, 116.4, 95, 0.92],
      // Japan / South Korea
      [35.7, 139.7, 82, 0.95],
      [37.5, 127.0, 66, 0.88],
      // India (Delhi NCR, Mumbai, Bengaluru, Indo-Gangetic Plain)
      [28.6, 77.2, 115, 1.0],
      [25.5, 85.0, 100, 0.86],
      [19.1, 72.9, 86, 0.94],
      [13.0, 77.6, 75, 0.86],
      [22.6, 88.4, 78, 0.9],
      // Southeast Asia (Jakarta, Bangkok, Manila, Ho Chi Minh)
      [-6.2, 106.8, 78, 0.95],
      [13.7, 100.5, 68, 0.88],
      [14.6, 121.0, 62, 0.86],
      // Middle East & North Africa (Cairo & Nile Delta, Dubai, Riyadh, Istanbul)
      [30.1, 31.3, 92, 1.0],
      [25.2, 55.3, 66, 0.92],
      [41.0, 29.0, 72, 0.88],
      // Sub-Saharan Africa Rapid Growth (Lagos, Kinshasa, Nairobi, Johannesburg)
      [6.5, 3.4, 88, 0.98],
      [-4.3, 15.3, 68, 0.88],
      [-1.3, 36.8, 62, 0.84],
      [-26.2, 28.0, 72, 0.86],
      // Europe (Blue Banana: London-Benelux-Ruhr-Milan, Paris, Madrid, Moscow)
      [51.5, -0.1, 84, 0.9],
      [51.0, 6.5, 92, 0.92],
      [48.8, 2.3, 72, 0.86],
      [45.5, 9.2, 72, 0.85],
      [40.4, -3.7, 62, 0.8],
      [55.7, 37.6, 82, 0.86],
      // North America (BosWash, Midwest, Texas Triangle, California, Mexico City)
      [40.7, -74.0, 105, 0.96],
      [41.8, -87.6, 85, 0.86],
      [32.8, -96.8, 92, 0.94],
      [34.0, -118.2, 92, 0.94],
      [19.4, -99.1, 86, 0.95],
      // South America (São Paulo–Rio, Buenos Aires, Bogotá, Lima)
      [-23.5, -46.6, 95, 0.96],
      [-34.6, -58.4, 78, 0.88],
      [4.7, -74.1, 62, 0.82],
      // Oceania (Sydney, Melbourne)
      [-33.8, 151.2, 64, 0.82],
    ];

    for (const [lat, lon, r, intensity] of urbanCorridors) {
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r,
        `rgba(255, 198, 70, ${intensity})`,
        `rgba(255, 112, 24, ${intensity * 0.72})`
      );
      // Hot incandescent core
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r * 0.35,
        'rgba(255, 244, 196, 0.95)',
        'rgba(255, 148, 42, 0.85)'
      );
    }

    ctx.restore();
  } else if (mode === 'water') {
    // Luminous cyan/aquamarine inland basins, major rivers, lakes, ice sheets + crimson water-loss alerts
    const majorRivers: Array<Array<[number, number]>> = [
      // Amazon River
      [[-4.2, -73.2], [-3.1, -60.0], [-2.4, -54.7], [-0.5, -49.5]],
      // Nile River
      [[0.4, 32.6], [9.5, 31.6], [15.6, 32.5], [24.0, 32.9], [30.1, 31.2], [31.4, 30.8]],
      // Congo River
      [[-8.0, 26.5], [0.5, 25.2], [2.0, 21.0], [-4.3, 15.3], [-6.0, 12.4]],
      // Mississippi River
      [[47.2, -95.2], [41.5, -90.5], [35.1, -90.1], [29.2, -89.2]],
      // Yangtze River
      [[33.0, 95.0], [29.5, 106.5], [30.6, 114.3], [31.4, 121.5]],
      // Mekong River
      [[31.0, 97.5], [20.0, 102.0], [13.5, 105.5], [10.0, 106.3]],
      // Ganges–Brahmaputra
      [[30.0, 78.2], [25.3, 83.0], [24.0, 89.5], [22.0, 89.2]],
      // Danube
      [[48.0, 8.5], [48.2, 16.4], [44.8, 20.5], [45.2, 29.5]],
      // Ob & Lena (Siberia)
      [[52.0, 84.0], [61.0, 69.0], [66.5, 72.0]],
      [[54.0, 106.0], [62.0, 129.7], [72.4, 126.5]],
    ];

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const river of majorRivers) {
      // Wide outer cyan glow
      ctx.beginPath();
      river.forEach(([lat, lon], idx) => {
        const x = lonToX(lon);
        const y = latToY(lat);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = 'rgba(14, 205, 255, 0.45)';
      ctx.lineWidth = 18;
      ctx.stroke();

      // Bright inner core
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.95)';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    // Major lakes, reservoirs, wetlands & coastal deltas
    const waterBodies: Array<[number, number, number]> = [
      [45.5, -84.0, 78], // Great Lakes
      [-1.0, 33.0, 64], // Lake Victoria & Rift Lakes
      [53.5, 108.0, 60], // Lake Baikal
      [41.5, 50.5, 76], // Caspian Sea
      [69.0, -48.0, 130], // Greenland meltwater margin
      [21.9, 89.2, 58], // Sundarbans Delta
      [64.2, 129.7, 74], // Siberian thermokarst lakes
    ];
    for (const [lat, lon, r] of waterBodies) {
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r,
        'rgba(56, 228, 255, 0.92)',
        'rgba(14, 165, 233, 0.55)'
      );
    }

    // Critical Shrinking Water Basins (vivid magenta/red hydrological stress rings)
    const shrinkingBasins: Array<[number, number, number]> = [
      [45.1, 59.55, 74], // Aral Sea
      [13.15, 14.1, 66], // Lake Chad
      [36.1, -114.7, 56], // Lake Mead / Colorado Basin
      [37.7, 45.3, 52], // Lake Urmia
      [-17.8, -57.1, 68], // Pantanal drought
      [36.8, -119.7, 52], // California Central Valley
    ];
    for (const [lat, lon, r] of shrinkingBasins) {
      drawRadialHotspot(
        ctx,
        lat,
        lon,
        r,
        'rgba(244, 63, 94, 0.92)',
        'rgba(251, 146, 60, 0.58)'
      );
      ctx.beginPath();
      ctx.arc(lonToX(lon), latToY(lat), r * 0.58, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else if (mode === 'climate') {
    // Global Climate Anomaly Map: Arctic Amplification (+2.5°C+), Equatorial warming, Marine Heatwaves
    // Arctic amplification band (intense crimson/amber across northern high latitudes)
    const arcticGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT * 0.34);
    arcticGrad.addColorStop(0, 'rgba(239, 68, 68, 0.88)');
    arcticGrad.addColorStop(0.45, 'rgba(249, 115, 22, 0.65)');
    arcticGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = arcticGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT * 0.34);

    // Subtle mid-latitude & tropical anomaly baseline
    const eqGrad = ctx.createLinearGradient(0, HEIGHT * 0.35, 0, HEIGHT * 0.68);
    eqGrad.addColorStop(0, 'rgba(250, 204, 21, 0.05)');
    eqGrad.addColorStop(0.5, 'rgba(251, 146, 60, 0.34)');
    eqGrad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
    ctx.fillStyle = eqGrad;
    ctx.fillRect(0, HEIGHT * 0.35, WIDTH, HEIGHT * 0.33);

    // Regional warming & marine heatwave hotspots
    const climateHotspots: Array<[number, number, number, string, string]> = [
      [68, 128, 175, 'rgba(255, 45, 72, 0.92)', 'rgba(251, 146, 60, 0.58)'], // Siberia
      [70, -45, 160, 'rgba(255, 45, 72, 0.9)', 'rgba(249, 115, 22, 0.55)'], // Greenland
      [46, 10, 125, 'rgba(249, 115, 22, 0.86)', 'rgba(250, 204, 21, 0.45)'], // Europe / Alps
      [-18, 148, 120, 'rgba(244, 63, 94, 0.82)', 'rgba(251, 146, 60, 0.45)'], // Great Barrier Reef MHW
      [0, -125, 165, 'rgba(251, 146, 60, 0.78)', 'rgba(250, 204, 21, 0.35)'], // Equatorial Pacific ENSO
      [25, 42, 140, 'rgba(239, 68, 68, 0.8)', 'rgba(245, 158, 11, 0.45)'], // MENA heat dome
      [-12, -57, 130, 'rgba(249, 115, 22, 0.8)', 'rgba(250, 204, 21, 0.4)'], // Amazon/Pantanal
      [-68, -64, 135, 'rgba(244, 63, 94, 0.75)', 'rgba(251, 146, 60, 0.4)'], // West Antarctic Peninsula
      [55, -30, 120, 'rgba(56, 189, 248, 0.65)', 'rgba(14, 165, 233, 0.25)'], // North Atlantic Cold Blob
    ];
    for (const [lat, lon, r, c1, c2] of climateHotspots) {
      drawRadialHotspot(ctx, lat, lon, r, c1, c2);
    }

    // Subtle atmospheric isotherm contour lines
    ctx.strokeStyle = 'rgba(255, 237, 213, 0.22)';
    ctx.lineWidth = 2;
    for (let lat = -60; lat <= 60; lat += 30) {
      const y = latToY(lat);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }

    // Highlight polar jet / thermal wave polygon subtly
    drawPolygonGlow(
      ctx,
      [
        [72, -160],
        [66, -110],
        [74, -45],
        [68, 30],
        [62, 115],
        [73, 170],
        [85, 170],
        [85, -160],
      ],
      'rgba(239, 68, 68, 0.22)'
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;

  textureCache.set(mode, texture);
  return texture;
}
