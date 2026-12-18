import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import type { MonitoringMode } from '../../types/terrawatch';
import { EARTH_RADIUS } from '../../utils/geo';
import { getModeOverlayTexture } from './ModeOverlayCanvas';

interface EarthGlobeProps {
  mode: MonitoringMode;
  overlayOpacity: number;
  dayNightEnabled: boolean;
  showClouds: boolean;
  showOrbits: boolean;
}

const MODE_ATMOSPHERE_COLOR: Record<MonitoringMode, string> = {
  optical: '#00C886',
  forest: '#00E08A',
  vegetation: '#8CEB54',
  urbanization: '#FF9838',
  water: '#38BDF8',
  climate: '#FB7185',
};

const EARTH_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const EARTH_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uSpecularMap;
  uniform sampler2D uModeOverlay;
  uniform vec3 uSunDir;
  uniform float uOverlayStrength;
  uniform float uDayNightMix;
  uniform vec3 uAtmosphereColor;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightColor = texture2D(uNightMap, vUv).rgb;
    float specMask = texture2D(uSpecularMap, vUv).r;
    vec4 overlay = texture2D(uModeOverlay, vUv);

    // Subtle rich contrast on base NASA Blue Marble
    dayColor = pow(dayColor, vec3(0.95)) * 1.08;

    // Solar illumination with realistic twilight terminator
    float NdotL = dot(N, L);
    float dayFactor = smoothstep(-0.22, 0.24, NdotL);
    float effectiveDay = mix(1.0, dayFactor, uDayNightMix);

    // Diffuse lighting
    float diffuse = mix(0.88, max(NdotL, 0.0) * 1.15 + 0.14, uDayNightMix);

    // Ocean specular glint on day side
    vec3 H = normalize(L + V);
    float specAngle = max(dot(N, H), 0.0);
    float specular = pow(specAngle, 28.0) * specMask * 0.42 * effectiveDay;

    // Night side: deep emerald-navy earth shadow + incandescent golden NASA Black Marble city lights
    vec3 nightAmbient = dayColor * vec3(0.05, 0.11, 0.10);
    vec3 cityGlow = nightColor * vec3(1.25, 0.96, 0.58) * 1.35;
    vec3 nightSurface = nightAmbient + cityGlow;

    vec3 litDay = dayColor * diffuse + vec3(0.75, 0.96, 0.90) * specular;

    // Twilight warm-emerald atmospheric band along terminator
    float twilight = smoothstep(-0.22, 0.0, NdotL) * (1.0 - smoothstep(0.0, 0.24, NdotL)) * uDayNightMix;
    vec3 baseEarth = mix(nightSurface, litDay, effectiveDay);
    baseEarth += vec3(0.08, 0.32, 0.24) * twilight * 0.55;

    // Composite Satellite Monitoring Mode Overlay
    if (uOverlayStrength > 0.01) {
      // Gently dim base earth under active data layer so geospatial heatmaps radiate clearly
      float dimFactor = mix(1.0, 0.52, uOverlayStrength * 0.85);
      vec3 dimmedBase = baseEarth * dimFactor;
      float pulse = 0.92 + 0.08 * sin(uTime * 2.2 + vUv.x * 12.0);
      float alpha = clamp(overlay.a * uOverlayStrength, 0.0, 0.95);
      vec3 emissiveOverlay = overlay.rgb * (1.15 * pulse);
      baseEarth = mix(dimmedBase, emissiveOverlay, alpha) + emissiveOverlay * alpha * 0.22;
    }

    // Inner atmospheric Fresnel scattering rim
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1);
    float sunRimBoost = mix(0.55, 1.0, effectiveDay);
    baseEarth += uAtmosphereColor * fresnel * 0.62 * sunRimBoost;

    gl_FragColor = vec4(baseEarth, 1.0);
  }
`;

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    float intensity = pow(0.68 - dot(normalize(vNormalWorld), normalize(vViewDir)), 3.6);
    intensity = clamp(intensity, 0.0, 1.0);
    gl_FragColor = vec4(uColor, intensity * 0.85);
  }
`;

function OrbitingSatellite({
  radius,
  speed,
  inclination,
  phase,
  color,
}: {
  radius: number;
  speed: number;
  inclination: number;
  phase: number;
  color: string;
}) {
  const satRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!satRef.current) return;
    const t = clock.getElapsedTime() * speed + phase;
    satRef.current.position.set(Math.cos(t) * radius, 0, Math.sin(t) * radius);
    satRef.current.rotation.y = -t;
  });

  const ringPoints = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [radius]);

  return (
    <group rotation={[inclination, phase * 0.7, 0]}>
      <lineLoop geometry={ringPoints}>
        <lineBasicMaterial color={color} transparent opacity={0.14} />
      </lineLoop>
      <group ref={satRef}>
        <mesh>
          <boxGeometry args={[0.032, 0.018, 0.022]} />
          <meshBasicMaterial color="#F2F7F3" />
        </mesh>
        {/* Solar wings */}
        <mesh position={[0.04, 0, 0]}>
          <boxGeometry args={[0.045, 0.003, 0.014]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <mesh position={[-0.04, 0, 0]}>
          <boxGeometry args={[0.045, 0.003, 0.014]} />
          <meshBasicMaterial color={color} />
        </mesh>
      </group>
    </group>
  );
}

export function EarthGlobe({
  mode,
  overlayOpacity,
  dayNightEnabled,
  showClouds,
  showOrbits,
}: EarthGlobeProps) {
  const [dayMap, nightMap, specMap, cloudsMap] = useLoader(THREE.TextureLoader, [
    '/textures/earth_day.jpg',
    '/textures/earth_night.jpg',
    '/textures/earth_specular.jpg',
    '/textures/earth_clouds.png',
  ]);

  useEffect(() => {
    dayMap.colorSpace = THREE.SRGBColorSpace;
    nightMap.colorSpace = THREE.SRGBColorSpace;
    cloudsMap.colorSpace = THREE.SRGBColorSpace;
    dayMap.anisotropy = 8;
    nightMap.anisotropy = 8;
  }, [dayMap, nightMap, cloudsMap]);

  const cloudsRef = useRef<THREE.Mesh>(null);
  const modeOverlayTexture = useMemo(() => getModeOverlayTexture(mode), [mode]);

  const earthUniforms = useMemo(
    () => ({
      uDayMap: { value: dayMap },
      uNightMap: { value: nightMap },
      uSpecularMap: { value: specMap },
      uModeOverlay: { value: modeOverlayTexture },
      uSunDir: { value: new THREE.Vector3(5.5, 2.2, 4.2).normalize() },
      uOverlayStrength: { value: mode === 'optical' ? 0.0 : overlayOpacity },
      uDayNightMix: { value: dayNightEnabled ? 1.0 : 0.0 },
      uAtmosphereColor: { value: new THREE.Color(MODE_ATMOSPHERE_COLOR[mode]) },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayMap, nightMap, specMap]
  );

  const atmosphereUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(MODE_ATMOSPHERE_COLOR[mode]) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Sync reactive props to shader uniforms cleanly
  useEffect(() => {
    earthUniforms.uModeOverlay.value = modeOverlayTexture;
    const targetColor = new THREE.Color(MODE_ATMOSPHERE_COLOR[mode]);
    earthUniforms.uAtmosphereColor.value.copy(targetColor);
    atmosphereUniforms.uColor.value.copy(targetColor);
  }, [mode, modeOverlayTexture, earthUniforms, atmosphereUniforms]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    earthUniforms.uTime.value = t;

    const targetStrength = mode === 'optical' ? 0.0 : overlayOpacity;
    earthUniforms.uOverlayStrength.value = THREE.MathUtils.lerp(
      earthUniforms.uOverlayStrength.value,
      targetStrength,
      Math.min(1, delta * 5.5)
    );

    const targetDayNight = dayNightEnabled ? 1.0 : 0.0;
    earthUniforms.uDayNightMix.value = THREE.MathUtils.lerp(
      earthUniforms.uDayNightMix.value,
      targetDayNight,
      Math.min(1, delta * 4.0)
    );

    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.018;
    }
  });

  const effectiveCloudOpacity = mode === 'optical' ? 0.42 : 0.16;

  return (
    <group>
      {/* Main Photorealistic 3D Earth Sphere */}
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS, 96, 96]} />
        <shaderMaterial
          vertexShader={EARTH_VERTEX_SHADER}
          fragmentShader={EARTH_FRAGMENT_SHADER}
          uniforms={earthUniforms}
        />
      </mesh>

      {/* Independent Cloud Layer */}
      {showClouds && (
        <mesh ref={cloudsRef}>
          <sphereGeometry args={[EARTH_RADIUS + 0.024, 64, 64]} />
          <meshStandardMaterial
            map={cloudsMap}
            transparent
            opacity={effectiveCloudOpacity}
            depthWrite={false}
            roughness={0.9}
          />
        </mesh>
      )}

      {/* Atmospheric Outer Glow Halo */}
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS + 0.17, 64, 64]} />
        <shaderMaterial
          vertexShader={ATMOSPHERE_VERTEX_SHADER}
          fragmentShader={ATMOSPHERE_FRAGMENT_SHADER}
          uniforms={atmosphereUniforms}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Polar & Sun-Synchronous Orbital Satellites */}
      {showOrbits && (
        <group>
          <OrbitingSatellite
            radius={EARTH_RADIUS + 0.46}
            speed={0.22}
            inclination={1.28}
            phase={0.4}
            color="#00B879"
          />
          <OrbitingSatellite
            radius={EARTH_RADIUS + 0.58}
            speed={-0.17}
            inclination={0.92}
            phase={2.5}
            color="#B7F36B"
          />
          <OrbitingSatellite
            radius={EARTH_RADIUS + 0.7}
            speed={0.14}
            inclination={-1.12}
            phase={4.2}
            color="#38BDF8"
          />
        </group>
      )}
    </group>
  );
}
