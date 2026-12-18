import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles, Stars } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type {
  EnvironmentalAlert,
  MonitoredLocation,
  MonitoringMode,
  NavSection,
} from '../../types/terrawatch';
import { latLonToCameraPosition } from '../../utils/geo';
import { EarthGlobe } from './EarthGlobe';
import { GlobeMarkers } from './GlobeMarkers';

export interface CameraTarget {
  lat: number;
  lon: number;
  distance: number;
  nonce: number;
}

interface EarthSceneProps {
  activeSection: NavSection;
  mode: MonitoringMode;
  overlayOpacity: number;
  dayNightEnabled: boolean;
  showClouds: boolean;
  showOrbits: boolean;
  locations: MonitoredLocation[];
  alerts: EnvironmentalAlert[];
  selectedLocationId: string | null;
  cameraTarget: CameraTarget | null;
  onSelectLocation: (loc: MonitoredLocation) => void;
}

function CameraController({
  activeSection,
  cameraTarget,
  controlsRef,
}: {
  activeSection: NavSection;
  cameraTarget: CameraTarget | null;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const desiredPosRef = useRef<THREE.Vector3 | null>(null);
  const isAnimatingRef = useRef(false);

  // Trigger smooth camera fly-to whenever cameraTarget updates
  useEffect(() => {
    if (!cameraTarget) return;
    desiredPosRef.current = latLonToCameraPosition(
      cameraTarget.lat,
      cameraTarget.lon,
      cameraTarget.distance
    );
    isAnimatingRef.current = true;
  }, [cameraTarget]);

  // Adjust framing gently when switching between Hero and Monitoring
  useEffect(() => {
    if (activeSection === 'home') {
      desiredPosRef.current = latLonToCameraPosition(14, -18, 5.45);
      isAnimatingRef.current = true;
    } else if (activeSection === 'monitoring' && !cameraTarget) {
      desiredPosRef.current = latLonToCameraPosition(10, 12, 5.15);
      isAnimatingRef.current = true;
    }
  }, [activeSection, cameraTarget]);

  // Cancel auto-flight immediately if user drags or zooms manually
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const onStart = () => {
      isAnimatingRef.current = false;
    };
    ctrl.addEventListener('start', onStart);
    return () => {
      ctrl.removeEventListener('start', onStart);
    };
  }, [controlsRef]);

  useFrame((_, delta) => {
    if (isAnimatingRef.current && desiredPosRef.current) {
      camera.position.lerp(desiredPosRef.current, Math.min(1, delta * 3.6));
      if (controlsRef.current) {
        controlsRef.current.target.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, delta * 4));
        controlsRef.current.update();
      }
      if (camera.position.distanceTo(desiredPosRef.current) < 0.03) {
        isAnimatingRef.current = false;
      }
    }
  });

  return null;
}

function EarthLoadingFallback() {
  return (
    <mesh>
      <sphereGeometry args={[2, 32, 32]} />
      <meshStandardMaterial color="#052E20" wireframe emissive="#00B879" emissiveIntensity={0.4} />
    </mesh>
  );
}

export function EarthScene({
  activeSection,
  mode,
  overlayOpacity,
  dayNightEnabled,
  showClouds,
  showOrbits,
  locations,
  alerts,
  selectedLocationId,
  cameraTarget,
  onSelectLocation,
}: EarthSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isInteractive = activeSection === 'home' || activeSection === 'monitoring';
  const shouldAutoRotate =
    activeSection === 'home' || (activeSection === 'monitoring' && !selectedLocationId && !cameraTarget);

  return (
    <div
      className="fixed inset-0 z-0 h-full w-full transition-opacity duration-700"
      style={{
        opacity: isInteractive ? 1 : 0.28,
        pointerEvents: isInteractive ? 'auto' : 'none',
      }}
    >
      <Canvas
        camera={{ position: [0, 1.3, 5.3], fov: 44, near: 0.1, far: 150 }}
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
      >
        <color attach="background" args={['#02100C']} />
        <ambientLight intensity={0.75} color="#C7F9E5" />
        <directionalLight position={[6, 3, 5]} intensity={1.8} color="#F2FFF8" />

        {/* Deep space starfield & ambient emerald micro-particles */}
        <Stars radius={65} depth={45} count={3600} factor={3.2} saturation={0.15} fade speed={0.4} />
        <Sparkles
          count={95}
          scale={11}
          size={1.6}
          speed={0.22}
          opacity={0.35}
          color="#00B879"
        />

        <Suspense fallback={<EarthLoadingFallback />}>
          <EarthGlobe
            mode={mode}
            overlayOpacity={overlayOpacity}
            dayNightEnabled={dayNightEnabled}
            showClouds={showClouds}
            showOrbits={showOrbits}
          />
          <GlobeMarkers
            locations={locations}
            alerts={alerts}
            selectedLocationId={selectedLocationId}
            mode={mode}
            showMarkers={activeSection === 'monitoring' || activeSection === 'home'}
            onSelectLocation={onSelectLocation}
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableZoom={true}
          enableRotate={true}
          enableDamping={true}
          dampingFactor={0.06}
          rotateSpeed={0.55}
          zoomSpeed={0.75}
          minDistance={2.85}
          maxDistance={8.5}
          autoRotate={shouldAutoRotate}
          autoRotateSpeed={activeSection === 'home' ? 0.55 : 0.25}
        />

        <CameraController
          activeSection={activeSection}
          cameraTarget={cameraTarget}
          controlsRef={controlsRef}
        />
      </Canvas>
    </div>
  );
}
