import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AIAssistant } from './components/ai/AIAssistant';
import { EarthErrorBoundary } from './components/earth/EarthErrorBoundary';
import { EarthFallback2D } from './components/earth/EarthFallback2D';
import { EarthScene, type CameraTarget } from './components/earth/EarthScene';
import { BottomNav } from './components/layout/BottomNav';
import { TopTelemetryBar } from './components/layout/TopTelemetryBar';
import { AboutView } from './components/views/AboutView';
import { AlertsView } from './components/views/AlertsView';
import { AnalysisView, type AnalysisTab } from './components/views/AnalysisView';
import { ExplorerView } from './components/views/ExplorerView';
import { HeroView } from './components/views/HeroView';
import {
  FALLBACK_ALERTS,
  FALLBACK_COMPARISONS,
  FALLBACK_GLOBAL_STATS,
  FALLBACK_LOCATIONS,
  FALLBACK_TIMESERIES,
} from './data/fallbackData';
import {
  getAlerts,
  getComparisons,
  getHealth,
  getLocations,
  getOverview,
  getTimeSeries,
} from './services/api';
import type {
  ComparisonScenario,
  EnvironmentalAlert,
  GlobalStats,
  MonitoredLocation,
  MonitoringMode,
  NavSection,
  TimeSeriesPoint,
} from './types/terrawatch';
import { CONTINENT_CAMERA_PRESETS, detectWebGLSupport } from './utils/geo';

export function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [analysisTab, setAnalysisTab] = useState<AnalysisTab>('comparison');
  const [comparisonScenarioId, setComparisonScenarioId] = useState<string | null>(null);

  // 3D Earth & Satellite Layer State
  const [mode, setMode] = useState<MonitoringMode>('optical');
  const [overlayOpacity, setOverlayOpacity] = useState<number>(0.82);
  const [dayNightEnabled, setDayNightEnabled] = useState<boolean>(true);
  const [showClouds, setShowClouds] = useState<boolean>(true);
  const [showOrbits, setShowOrbits] = useState<boolean>(true);
  const [use2DFallback, setUse2DFallback] = useState<boolean>(() => !detectWebGLSupport());

  // Geospatial Data State
  const [stats, setStats] = useState<GlobalStats>(FALLBACK_GLOBAL_STATS);
  const [locations, setLocations] = useState<MonitoredLocation[]>(FALLBACK_LOCATIONS);
  const [alerts, setAlerts] = useState<EnvironmentalAlert[]>(FALLBACK_ALERTS);
  const [timeSeries, setTimeSeries] = useState<TimeSeriesPoint[]>(FALLBACK_TIMESERIES);
  const [comparisons, setComparisons] = useState<ComparisonScenario[]>(FALLBACK_COMPARISONS);
  const [nasaEonetLive, setNasaEonetLive] = useState<boolean>(false);
  const [backendConnected, setBackendConnected] = useState<boolean>(false);

  // Selection & Camera Flight State
  const [selectedContinent, setSelectedContinent] = useState<string>('All');
  const [selectedLocation, setSelectedLocation] = useState<MonitoredLocation | null>(null);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);

  // Floating Global AI Drawer State
  const [aiDrawerOpen, setAiDrawerOpen] = useState<boolean>(false);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | null>(null);

  // Hydrate live data from FastAPI backend
  useEffect(() => {
    let active = true;
    async function loadAll() {
      const [health, overview, locs, alertRes, ts, comps] = await Promise.all([
        getHealth(),
        getOverview(),
        getLocations(),
        getAlerts(),
        getTimeSeries(2000, 2026),
        getComparisons(),
      ]);
      if (!active) return;
      setBackendConnected(health.backend_connected);
      setNasaEonetLive(overview.nasa_eonet_live || alertRes.nasa_eonet_live);
      setStats(overview.stats);
      setLocations(locs);
      setAlerts(alertRes.alerts);
      setTimeSeries(ts);
      setComparisons(comps);
    }
    void loadAll();
    return () => {
      active = false;
    };
  }, []);

  const flyToCoordinate = useCallback((lat: number, lon: number, distance = 3.75) => {
    setCameraTarget({ lat, lon, distance, nonce: Date.now() });
  }, []);

  const handleSelectLocation = useCallback(
    (loc: MonitoredLocation | null) => {
      setSelectedLocation(loc);
      if (loc) {
        if (activeSection !== 'monitoring') {
          setActiveSection('monitoring');
        }
        flyToCoordinate(loc.lat, loc.lon, 3.65);
      }
    },
    [activeSection, flyToCoordinate]
  );

  const handleSelectContinent = useCallback(
    (continent: string) => {
      setSelectedContinent(continent);
      const preset = CONTINENT_CAMERA_PRESETS[continent] ?? CONTINENT_CAMERA_PRESETS.All;
      flyToCoordinate(preset.lat, preset.lon, preset.distance);
    },
    [flyToCoordinate]
  );

  const handleLocateLocationId = useCallback(
    (locationId: string) => {
      const found = locations.find((l) => l.id === locationId);
      setAiDrawerOpen(false);
      setActiveSection('monitoring');
      if (found) {
        setSelectedLocation(found);
        flyToCoordinate(found.lat, found.lon, 3.65);
      }
    },
    [locations, flyToCoordinate]
  );

  const handleLocateAlertOnGlobe = useCallback(
    (alert: EnvironmentalAlert) => {
      setActiveSection('monitoring');
      if (alert.location_id) {
        const matched = locations.find((l) => l.id === alert.location_id) ?? null;
        setSelectedLocation(matched);
      }
      // Switch to most relevant satellite mode automatically
      const cat = alert.category.toLowerCase();
      if (cat.includes('deforest')) setMode('forest');
      else if (cat.includes('veg') || cat.includes('drought')) setMode('vegetation');
      else if (cat.includes('urban')) setMode('urbanization');
      else if (cat.includes('water') || cat.includes('flood')) setMode('water');
      else if (cat.includes('climate') || cat.includes('wildfire')) setMode('climate');

      flyToCoordinate(alert.lat, alert.lon, 3.6);
    },
    [locations, flyToCoordinate]
  );

  const handleAskAIAboutLocation = useCallback((loc: MonitoredLocation) => {
    setSelectedLocation(loc);
    setAiInitialPrompt(`What environmental changes occurred in ${loc.short_name}?`);
    setAiDrawerOpen(true);
  }, []);

  const handleOpenComparisonForLocation = useCallback(
    (loc: MonitoredLocation) => {
      const matchedScenario = comparisons.find((c) => c.location_id === loc.id);
      setComparisonScenarioId(matchedScenario?.id ?? comparisons[0]?.id ?? null);
      setAnalysisTab('comparison');
      setActiveSection('analysis');
    },
    [comparisons]
  );

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleViewMonitoringData = useCallback(() => {
    setAnalysisTab('charts');
    setActiveSection('analysis');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#031812] text-[#F2F7F3]">
      {/* Subtle atmospheric emerald radial vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(circle_at_50%_45%,rgba(0,184,121,0.08)_0%,rgba(3,24,18,0.52)_72%,rgba(2,14,10,0.92)_100%)]"
      />

      {/* Persistent Interactive 3D Earth (or Automatic / Toggled 2D Orthographic Fallback) */}
      {use2DFallback ? (
        <EarthFallback2D
          activeSection={activeSection}
          mode={mode}
          locations={locations}
          selectedLocationId={selectedLocation?.id ?? null}
          onSelectLocation={handleSelectLocation}
        />
      ) : (
        <EarthErrorBoundary
          onWebGLError={() => setUse2DFallback(true)}
          fallback={
            <EarthFallback2D
              activeSection={activeSection}
              mode={mode}
              locations={locations}
              selectedLocationId={selectedLocation?.id ?? null}
              onSelectLocation={handleSelectLocation}
            />
          }
        >
          <EarthScene
            activeSection={activeSection}
            mode={mode}
            overlayOpacity={overlayOpacity}
            dayNightEnabled={dayNightEnabled}
            showClouds={showClouds}
            showOrbits={showOrbits}
            locations={locations}
            alerts={alerts}
            selectedLocationId={selectedLocation?.id ?? null}
            cameraTarget={cameraTarget}
            onSelectLocation={handleSelectLocation}
          />
        </EarthErrorBoundary>
      )}

      {/* Minimal Top Orbital Telemetry Bar */}
      <TopTelemetryBar
        activeSection={activeSection}
        mode={mode}
        nasaEonetLive={nasaEonetLive}
        use2DFallback={use2DFallback}
        onToggle2D={() => setUse2DFallback((v) => !v)}
        onOpenAI={() => {
          setAiInitialPrompt(null);
          setAiDrawerOpen(true);
        }}
        onGoHome={() => handleNavigate('home')}
      />

      {/* Cinematic View Transitions */}
      <main className="relative z-10">
        <AnimatePresence mode="wait">
          {activeSection === 'home' && (
            <HeroView
              key="home"
              stats={stats}
              onNavigate={handleNavigate}
              onViewMonitoringData={handleViewMonitoringData}
            />
          )}

          {activeSection === 'monitoring' && (
            <ExplorerView
              key="monitoring"
              mode={mode}
              onChangeMode={setMode}
              overlayOpacity={overlayOpacity}
              onChangeOpacity={setOverlayOpacity}
              dayNightEnabled={dayNightEnabled}
              onToggleDayNight={() => setDayNightEnabled((v) => !v)}
              showClouds={showClouds}
              onToggleClouds={() => setShowClouds((v) => !v)}
              showOrbits={showOrbits}
              onToggleOrbits={() => setShowOrbits((v) => !v)}
              locations={locations}
              selectedContinent={selectedContinent}
              onSelectContinent={handleSelectContinent}
              selectedLocation={selectedLocation}
              onSelectLocation={handleSelectLocation}
              onAskAIAboutLocation={handleAskAIAboutLocation}
              onOpenComparisonForLocation={handleOpenComparisonForLocation}
            />
          )}

          {activeSection === 'analysis' && (
            <AnalysisView
              key={`analysis-${analysisTab}-${comparisonScenarioId ?? 'default'}`}
              initialTab={analysisTab}
              initialScenarioId={comparisonScenarioId}
              scenarios={comparisons}
              timeSeries={timeSeries}
              locations={locations}
              focusLocation={selectedLocation}
              onLocateOnGlobe={handleLocateLocationId}
            />
          )}

          {activeSection === 'alerts' && (
            <AlertsView
              key="alerts"
              alerts={alerts}
              nasaEonetLive={nasaEonetLive}
              onLocateAlertOnGlobe={handleLocateAlertOnGlobe}
            />
          )}

          {activeSection === 'about' && (
            <AboutView
              key="about"
              backendConnected={backendConnected}
              nasaEonetLive={nasaEonetLive}
              monitoredCount={locations.length}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Floating Horizontal Navigation Bar */}
      <BottomNav
        activeSection={activeSection}
        onNavigate={handleNavigate}
        alertCount={alerts.length}
      />

      {/* Global Slide-Over AI Environmental Intelligence Drawer */}
      <AnimatePresence>
        {aiDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-[#02100C]/65 p-3 backdrop-blur-sm sm:p-5"
            onClick={() => setAiDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: 64, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 64, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              className="h-full w-full max-w-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <AIAssistant
                locations={locations}
                focusLocation={selectedLocation}
                initialPrompt={aiInitialPrompt}
                onLocateOnGlobe={handleLocateLocationId}
                isDrawer
                onClose={() => setAiDrawerOpen(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
