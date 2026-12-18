import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, GitCompare, Sparkles } from 'lucide-react';
import type {
  ComparisonScenario,
  MonitoredLocation,
  TimeSeriesPoint,
} from '../../types/terrawatch';
import { AIAssistant } from '../ai/AIAssistant';
import { EnvironmentalCharts } from '../charts/EnvironmentalCharts';
import { SatelliteComparison } from '../comparison/SatelliteComparison';

export type AnalysisTab = 'comparison' | 'charts' | 'ai';

interface AnalysisViewProps {
  initialTab: AnalysisTab;
  initialScenarioId?: string | null;
  scenarios: ComparisonScenario[];
  timeSeries: TimeSeriesPoint[];
  locations: MonitoredLocation[];
  focusLocation: MonitoredLocation | null;
  onLocateOnGlobe: (locationId: string) => void;
}

export function AnalysisView({
  initialTab,
  initialScenarioId,
  scenarios,
  timeSeries,
  locations,
  focusLocation,
  onLocateOnGlobe,
}: AnalysisViewProps) {
  const [activeTab, setActiveTab] = useState<AnalysisTab>(initialTab);

  const tabs: Array<{ id: AnalysisTab; label: string; icon: typeof GitCompare }> = [
    { id: 'comparison', label: 'BEFORE & AFTER SATELLITE', icon: GitCompare },
    { id: 'charts', label: 'DATA VISUALIZATION', icon: BarChart3 },
    { id: 'ai', label: 'AI INTELLIGENCE', icon: Sparkles },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.4 }}
      className="relative z-10 mx-auto min-h-screen w-full max-w-7xl px-4 pt-20 pb-28 sm:px-6 lg:px-8"
    >
      {/* Header & Sub-Tab Switcher */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold tracking-[0.2em] text-[#00B879] uppercase">
            Orbital Change Detection & Analytics
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F2F7F3] sm:text-4xl">
            Environmental Intelligence Suite
          </h1>
        </div>

        <div className="terra-glass flex flex-wrap items-center gap-1.5 rounded-2xl p-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold tracking-wider transition ${
                  isActive
                    ? 'bg-gradient-to-r from-[#00B879] to-[#B7F36B] text-[#031812] shadow-[0_0_20px_rgba(0,184,121,0.45)]'
                    : 'text-[#B9E8D1] hover:bg-[#052E20] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Panel */}
      {activeTab === 'comparison' && (
        <SatelliteComparison
          scenarios={scenarios}
          initialScenarioId={initialScenarioId}
          onLocateOnGlobe={onLocateOnGlobe}
        />
      )}

      {activeTab === 'charts' && (
        <EnvironmentalCharts timeSeries={timeSeries} locations={locations} />
      )}

      {activeTab === 'ai' && (
        <AIAssistant
          locations={locations}
          focusLocation={focusLocation}
          onLocateOnGlobe={onLocateOnGlobe}
        />
      )}
    </motion.section>
  );
}
