import * as THREE from 'three';

export const EARTH_RADIUS = 2.0;

/**
 * Converts geographic latitude / longitude (degrees) into a 3D point on a
 * Three.js SphereGeometry with matching equirectangular UV orientation.
 */
export function latLonToVector3(
  lat: number,
  lon: number,
  radius: number = EARTH_RADIUS
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

/**
 * Returns a camera position looking directly at (lat, lon) from a specified distance.
 */
export function latLonToCameraPosition(
  lat: number,
  lon: number,
  distance: number = 4.6
): THREE.Vector3 {
  return latLonToVector3(lat, lon, distance);
}

export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
    return false;
  }
}

export const CONTINENT_CAMERA_PRESETS: Record<
  string,
  { label: string; lat: number; lon: number; distance: number }
> = {
  All: { label: 'Global View', lat: 14, lon: 12, distance: 5.5 },
  'South America': { label: 'South America', lat: -12, lon: -60, distance: 4.35 },
  Africa: { label: 'Africa', lat: 6, lon: 20, distance: 4.45 },
  Asia: { label: 'Asia', lat: 28, lon: 96, distance: 4.55 },
  Europe: { label: 'Europe', lat: 48, lon: 12, distance: 4.05 },
  'North America': { label: 'North America', lat: 46, lon: -96, distance: 4.45 },
  Oceania: { label: 'Oceania', lat: -22, lon: 138, distance: 4.35 },
};
