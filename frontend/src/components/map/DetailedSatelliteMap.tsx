import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, Maximize2, X } from 'lucide-react';
import type { MonitoredLocation } from '../../types/terrawatch';
import { ProvenanceBadge } from '../layout/ProvenanceBadge';

interface DetailedSatelliteMapProps {
  location: MonitoredLocation;
  allLocations: MonitoredLocation[];
  onSelectLocation: (loc: MonitoredLocation) => void;
  onClose: () => void;
}

type SatelliteLayerKey = 'esri' | 'nasa_modis' | 'nasa_viirs_veg' | 'nasa_ndvi';

const LAYER_CONFIG: Record<
  SatelliteLayerKey,
  { name: string; url: string; attribution: string; maxZoom: number; note: string }
> = {
  esri: {
    name: 'High-Res Satellite (ESRI)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 17,
    note: 'Sub-meter optical composite mosaic',
  },
  nasa_modis: {
    name: 'NASA MODIS True Color',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/2024-08-15/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
    attribution: 'NASA EOSDIS Global Imagery Browse Services (GIBS)',
    maxZoom: 9,
    note: 'Genuine NASA Terra orbital snapshot (2024-08-15)',
  },
  nasa_viirs_veg: {
    name: 'NASA VIIRS Vegetation',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_BandsM11-I2-I1/default/2024-08-15/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
    attribution: 'NASA EOSDIS GIBS VIIRS False-Color Vegetation/Burn Bands',
    maxZoom: 9,
    note: 'False-color vegetation & clearing contrast (green = healthy canopy, rust = bare/cleared)',
  },
  nasa_ndvi: {
    name: 'NASA MODIS NDVI (16-Day)',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_L3_NDVI_16Day/default/2024-08-12/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png',
    attribution: 'NASA EOSDIS GIBS MODIS Terra L3 16-Day NDVI',
    maxZoom: 9,
    note: 'Genuine 16-day vegetation greenness reflectance layer (2024-08-12)',
  },
};

export function DetailedSatelliteMap({
  location,
  allLocations,
  onSelectLocation,
  onClose,
}: DetailedSatelliteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [activeLayer, setActiveLayer] = useState<SatelliteLayerKey>('esri');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [location.lat, location.lon],
      zoom: 7,
      minZoom: 2,
      maxZoom: 16,
      zoomControl: true,
    });

    const cfg = LAYER_CONFIG.esri;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);

    // Add interactive monitored markers
    allLocations.forEach((loc) => {
      const isFocused = loc.id === location.id;
      const color =
        loc.condition === 'CRITICAL'
          ? '#FF5252'
          : loc.condition === 'WARNING'
          ? '#FFB020'
          : '#00B879';

      const marker = L.circleMarker([loc.lat, loc.lon], {
        radius: isFocused ? 10 : 7,
        color: '#F2F7F3',
        weight: isFocused ? 2.5 : 1.5,
        fillColor: color,
        fillOpacity: 0.9,
      }).addTo(map);

      marker.bindPopup(
        `<div style="min-width:170px">
          <div style="font-weight:700;color:#B7F36B;margin-bottom:2px">${loc.short_name}</div>
          <div style="font-size:11px;color:#B9E8D1">${loc.country} · ${loc.condition}</div>
          <div style="font-size:11px;margin-top:4px">Forest: <b>${loc.forest_cover_pct}%</b> | NDVI: <b>${loc.ndvi}</b></div>
        </div>`
      );
      marker.on('click', () => onSelectLocation(loc));
      if (isFocused) marker.openPopup();
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fly to new location when changed
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.flyTo([location.lat, location.lon], activeLayer === 'esri' ? 8 : 7, {
      duration: 1.1,
    });
  }, [location, activeLayer]);

  // Swap tile source cleanly
  useEffect(() => {
    if (!mapRef.current) return;
    if (tileLayerRef.current) {
      mapRef.current.removeLayer(tileLayerRef.current);
    }
    const cfg = LAYER_CONFIG[activeLayer];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(mapRef.current);

    if (mapRef.current.getZoom() > cfg.maxZoom) {
      mapRef.current.setZoom(cfg.maxZoom);
    }
  }, [activeLayer]);

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#02100C]/80 p-3 backdrop-blur-md sm:p-6">
      <div className="terra-glass-strong flex h-[86vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#00B879]/25 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2.5">
              <Maximize2 className="h-4 w-4 text-[#00B879]" />
              <h3 className="font-display text-base font-bold text-[#F2F7F3] sm:text-lg">
                2D Geospatial Satellite Inspector — {location.name}
              </h3>
              <ProvenanceBadge provenance="observed" compact />
            </div>
            <p className="mt-0.5 text-xs text-[#B9E8D1]/75">
              {location.lat.toFixed(2)}°, {location.lon.toFixed(2)}° · {LAYER_CONFIG[activeLayer].note}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-[#00B879]/25 bg-[#031812]/80 p-1">
              <Layers className="ml-1.5 h-3.5 w-3.5 text-[#00B879]" />
              {(Object.keys(LAYER_CONFIG) as SatelliteLayerKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveLayer(key)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    activeLayer === key
                      ? 'bg-[#00B879] text-[#031812]'
                      : 'text-[#B9E8D1] hover:bg-[#052E20]'
                  }`}
                >
                  {LAYER_CONFIG[key].name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#00B879]/30 bg-[#052E20]/80 text-[#B9E8D1] transition hover:border-[#B7F36B] hover:text-white"
              aria-label="Close 2D Satellite Map"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Leaflet Map Container */}
        <div className="relative flex-1">
          <div ref={containerRef} className="h-full w-full" />

          {/* Bottom coordinate & telemetry strip */}
          <div className="pointer-events-none absolute right-4 bottom-4 left-4 z-[400] flex flex-wrap items-center justify-between gap-2">
            <div className="terra-glass rounded-xl px-3.5 py-2 text-xs text-[#B9E8D1]">
              <span className="font-semibold text-[#B7F36B]">Biome:</span> {location.biome} ·{' '}
              <span className="font-semibold text-[#B7F36B]">Forest:</span>{' '}
              {location.forest_cover_pct}% ({location.forest_change_5yr_pct > 0 ? '+' : ''}
              {location.forest_change_5yr_pct}%) ·{' '}
              <span className="font-semibold text-[#B7F36B]">NDVI:</span> {location.ndvi}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
