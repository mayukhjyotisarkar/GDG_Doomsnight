import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type {
  EnvironmentalAlert,
  MonitoredLocation,
  MonitoringMode,
} from '../../types/terrawatch';
import { EARTH_RADIUS, latLonToVector3 } from '../../utils/geo';

interface GlobeMarkersProps {
  locations: MonitoredLocation[];
  alerts: EnvironmentalAlert[];
  selectedLocationId: string | null;
  mode: MonitoringMode;
  showMarkers: boolean;
  onSelectLocation: (loc: MonitoredLocation) => void;
}

function getMarkerColor(loc: MonitoredLocation, mode: MonitoringMode): string {
  if (mode === 'forest') {
    return loc.forest_change_5yr_pct <= -3 ? '#FF4D4D' : '#00E08A';
  }
  if (mode === 'vegetation') {
    return loc.ndvi_change_yr <= -0.025
      ? '#EF4444'
      : loc.ndvi < 0.45
      ? '#FACC15'
      : '#B7F36B';
  }
  if (mode === 'urbanization') {
    return loc.urban_growth_pct >= 5 ? '#FF9838' : '#FCD34D';
  }
  if (mode === 'water') {
    return loc.water_change_pct <= -8 ? '#F43F5E' : '#38BDF8';
  }
  if (mode === 'climate') {
    return loc.temp_anomaly_c >= 2.0 ? '#FF3B5C' : '#FB923C';
  }
  // Optical mode — color by environmental status
  if (loc.condition === 'CRITICAL') return '#FF5252';
  if (loc.condition === 'WARNING') return '#FFB020';
  return '#B7F36B';
}

function LocationPin({
  location,
  isSelected,
  color,
  onSelect,
}: {
  location: MonitoredLocation;
  isSelected: boolean;
  color: string;
  onSelect: (loc: MonitoredLocation) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const pulseRef = useRef<THREE.Mesh>(null);

  const { position, quaternion } = useMemo(() => {
    const pos = latLonToVector3(location.lat, location.lon, EARTH_RADIUS + 0.015);
    const up = new THREE.Vector3(0, 1, 0);
    const normal = pos.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(up, normal);
    return { position: pos, quaternion: quat };
  }, [location.lat, location.lon]);

  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const t = clock.getElapsedTime();
    const s = 1 + ((Math.sin(t * 3.0 + location.lon) + 1) * 0.5) * (isSelected ? 1.15 : 0.65);
    pulseRef.current.scale.set(s, s, s);
  });

  return (
    <group position={position} quaternion={quaternion}>
      {/* Glowing surface ring */}
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[0.026, 0.044, 28]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isSelected ? 0.92 : 0.65}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Vertical light stem */}
      <mesh position={[0, isSelected ? 0.095 : 0.055, 0]}>
        <cylinderGeometry args={[0.004, 0.004, isSelected ? 0.19 : 0.11, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} />
      </mesh>

      {/* Interactive orb beacon */}
      <mesh
        position={[0, isSelected ? 0.19 : 0.11, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(location);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[isSelected || hovered ? 0.042 : 0.03, 18, 18]} />
        <meshBasicMaterial color={isSelected ? '#FFFFFF' : color} />
      </mesh>

      {/* Invisible larger hit target for effortless mobile & mouse clicking */}
      <mesh
        position={[0, 0.1, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(location);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[0.095, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Crisp Hover / Selected Floating Label */}
      {(hovered || isSelected) && (
        <Html
          position={[0, isSelected ? 0.27 : 0.2, 0]}
          center
          distanceFactor={8}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-lg border border-[#00B879]/50 bg-[#031812]/90 px-2.5 py-1 text-[11px] font-medium text-[#F2F7F3] shadow-[0_0_20px_rgba(0,184,121,0.35)] backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="font-display tracking-wide">{location.short_name}</span>
            </div>
            <div className="text-[9px] text-[#B9E8D1]/80">
              {location.country} · {location.condition}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

export function GlobeMarkers({
  locations,
  alerts,
  selectedLocationId,
  mode,
  showMarkers,
  onSelectLocation,
}: GlobeMarkersProps) {
  // Additional live NASA EONET pins that aren't tied to a curated location_id
  const liveEonetPins = useMemo(
    () => alerts.filter((a) => !a.location_id).slice(0, 8),
    [alerts]
  );

  if (!showMarkers) return null;

  return (
    <group>
      {locations.map((loc) => (
        <LocationPin
          key={loc.id}
          location={loc}
          isSelected={loc.id === selectedLocationId}
          color={getMarkerColor(loc, mode)}
          onSelect={onSelectLocation}
        />
      ))}

      {/* Subtle live NASA EONET micro-beacons */}
      {liveEonetPins.map((alert) => {
        const pos = latLonToVector3(alert.lat, alert.lon, EARTH_RADIUS + 0.035);
        return (
          <mesh key={alert.id} position={pos}>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshBasicMaterial color="#FF6B6B" transparent opacity={0.85} />
          </mesh>
        );
      })}
    </group>
  );
}
