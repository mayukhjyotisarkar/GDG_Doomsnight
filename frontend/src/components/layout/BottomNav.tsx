import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Globe2,
  Info,
} from 'lucide-react';
import type { NavSection } from '../../types/terrawatch';

interface BottomNavProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  alertCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Globe2;
}> = [
  { id: 'home', label: 'HOME', icon: Globe2 },
  { id: 'monitoring', label: 'LIVE MONITORING', icon: Activity },
  { id: 'analysis', label: 'ANALYSIS', icon: BarChart3 },
  { id: 'alerts', label: 'ALERTS', icon: AlertTriangle },
  { id: 'about', label: 'ABOUT', icon: Info },
];

export function BottomNav({ activeSection, onNavigate, alertCount }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="pointer-events-auto fixed bottom-4 left-1/2 z-40 w-[min(95vw,760px)] -translate-x-1/2"
    >
      <div className="terra-glass-strong flex items-center justify-between gap-1 rounded-2xl px-2 py-1.5 sm:px-3 sm:py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[10px] font-semibold tracking-wider transition-colors sm:px-3.5 sm:text-xs ${
                isActive
                  ? 'text-[#031812]'
                  : 'text-[#B9E8D1]/80 hover:bg-[#00B879]/10 hover:text-[#F2F7F3]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="terra-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#00B879] to-[#B7F36B] shadow-[0_0_24px_rgba(0,184,121,0.55)]"
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xs:inline sm:inline">{item.label}</span>
                {item.id === 'alerts' && alertCount > 0 && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                      isActive
                        ? 'bg-[#031812]/25 text-[#031812]'
                        : 'bg-rose-500/25 text-rose-300 ring-1 ring-rose-400/40'
                    }`}
                  >
                    {alertCount}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
