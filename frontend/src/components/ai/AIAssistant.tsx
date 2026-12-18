import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Crosshair,
  Download,
  FileText,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { queryAI } from '../../services/api';
import type { AIAnalysisResponse, MonitoredLocation } from '../../types/terrawatch';

interface AIAssistantProps {
  locations: MonitoredLocation[];
  focusLocation?: MonitoredLocation | null;
  initialPrompt?: string | null;
  onLocateOnGlobe: (locationId: string) => void;
  isDrawer?: boolean;
  onClose?: () => void;
}

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  response?: AIAnalysisResponse;
}

const EXAMPLE_PROMPTS = [
  'Which regions show declining vegetation health?',
  'Where has forest cover decreased?',
  'Compare urban expansion in Cairo and Pearl River Delta.',
  'What environmental changes occurred in the Amazon Basin?',
  'Analyze global surface water loss and shrinking basins.',
];

function renderFormattedMarkdown(text: string) {
  return text.split('\n').map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-1.5" />;
    if (trimmed.startsWith('### ')) {
      return (
        <h4
          key={idx}
          className="mt-1 mb-1.5 font-display text-sm font-bold text-[#B7F36B]"
        >
          {trimmed.replace('### ', '')}
        </h4>
      );
    }
    const isBullet = trimmed.startsWith('- ');
    const content = isBullet ? trimmed.slice(2) : trimmed;
    const parts = content.split(/(\*\*.*?\*\*|`.*?`)/g);
    const rendered = parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-[#F2F7F3]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            className="rounded bg-[#00B879]/20 px-1.5 py-0.5 font-mono text-[11px] text-[#B7F36B]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={i}>{part}</span>;
    });

    if (isBullet) {
      return (
        <div key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-[#B9E8D1]">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00B879]" />
          <span>{rendered}</span>
        </div>
      );
    }
    return (
      <p key={idx} className="text-xs leading-relaxed text-[#B9E8D1]">
        {rendered}
      </p>
    );
  });
}

export function AIAssistant({
  locations,
  focusLocation,
  initialPrompt,
  onLocateOnGlobe,
  isDrawer = false,
  onClose,
}: AIAssistantProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: '### TERRA-AI Orbital Intelligence Online\n\nI interpret multi-sensor satellite data (MODIS, Sentinel-1/2/3, Landsat-9, NASA EONET) across **14 priority global biomes**. Ask about deforestation fronts, NDVI declines, urban sprawl comparisons, hydrological collapse, or generate a concise regional report.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastInitialPromptRef = useRef<string | null>(null);

  const runPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;

    const userMsg: ChatEntry = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setEntries((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const res = await queryAI(clean, focusLocation?.id ?? null);
    const botMsg: ChatEntry = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: res.answer,
      response: res,
    };
    setEntries((prev) => [...prev, botMsg]);
    setLoading(false);
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt !== lastInitialPromptRef.current) {
      lastInitialPromptRef.current = initialPrompt;
      void runPrompt(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, loading]);

  const downloadReport = (res: AIAnalysisResponse) => {
    if (!res.report) return;
    const r = res.report;
    const md = [
      `# TERRAWATCH Environmental Intelligence Report`,
      `**Report ID:** ${r.report_id}`,
      `**Generated:** ${r.generated_at}`,
      `**Location:** ${r.location_name} (${r.coordinates})`,
      `**Biome:** ${r.biome} | **Status:** ${r.status}`,
      `**Data Source:** ${r.data_source} (${r.provenance})`,
      ``,
      `## Executive Summary`,
      r.executive_summary,
      ``,
      `## Observed Satellite Changes`,
      ...r.observed_changes.map((c) => `- ${c}`),
      ``,
      `## Ecological Consequences`,
      ...r.ecological_consequences.map((c) => `- ${c}`),
      ``,
      `## Recommended Investigations`,
      ...r.recommended_actions.map((c) => `- ${c}`),
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${r.report_id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const containerClasses = isDrawer
    ? 'terra-glass-strong flex h-full w-full flex-col overflow-hidden rounded-3xl'
    : 'terra-glass-strong flex min-h-[640px] flex-col overflow-hidden rounded-3xl';

  return (
    <div className={containerClasses}>
      {/* Glowing Futuristic AI Header */}
      <div className="relative overflow-hidden border-b border-[#00B879]/30 bg-gradient-to-r from-[#052E20]/90 via-[#031812]/90 to-[#052E20]/90 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-[#00B879]/20 ring-1 ring-[#B7F36B]/50">
              <span className="animate-pulse-ring absolute inset-0 rounded-2xl border border-[#00B879]" />
              <Sparkles className="h-5 w-5 text-[#B7F36B]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-bold tracking-wide text-[#F2F7F3]">
                  TERRA-AI ENVIRONMENTAL INTELLIGENCE
                </h3>
                <span className="rounded-full bg-[#00B879]/25 px-2 py-0.5 text-[9px] font-bold tracking-widest text-[#B7F36B]">
                  ONLINE
                </span>
              </div>
              <p className="text-[11px] text-[#B9E8D1]/75">
                {focusLocation
                  ? `Focused Context: ${focusLocation.name}`
                  : 'Planetary Multi-Sensor Analysis & Report Synthesizer'}
              </p>
            </div>
          </div>

          {/* Animated Telemetry Bars + Optional Close */}
          <div className="flex items-center gap-3">
            <div className="hidden items-end gap-1 sm:flex" aria-hidden="true">
              {[12, 22, 16, 26, 14, 20].map((h, i) => (
                <motion.span
                  key={i}
                  animate={{ height: [h * 0.45, h, h * 0.55] }}
                  transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.14 }}
                  className="w-1 rounded-full bg-gradient-to-t from-[#00B879] to-[#B7F36B]"
                />
              ))}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#00B879]/30 bg-[#031812]/80 text-[#B9E8D1] hover:border-[#B7F36B] hover:text-white"
                aria-label="Close Terra AI Drawer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Chat & Animated Data Visualization Stream */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {entries.map((entry) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex flex-col ${
              entry.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[95%] rounded-2xl p-4 sm:max-w-[88%] ${
                entry.role === 'user'
                  ? 'border border-[#B7F36B]/40 bg-[#00B879]/20 text-[#F2F7F3]'
                  : 'border border-[#00B879]/25 bg-[#031812]/85 text-[#B9E8D1]'
              }`}
            >
              {entry.role === 'assistant' && (
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-[#00B879] uppercase">
                  <Bot className="h-3.5 w-3.5" />
                  <span>TERRA-AI SYNTHESIS</span>
                </div>
              )}

              <div className="space-y-1">
                {entry.role === 'user' ? (
                  <p className="text-xs font-medium text-[#F2F7F3] sm:text-sm">{entry.text}</p>
                ) : (
                  renderFormattedMarkdown(entry.text)
                )}
              </div>

              {/* AI Highlights + Dynamic Inline Chart + Globe Links + Report Export */}
              {entry.response && (
                <div className="mt-4 space-y-3 border-t border-[#00B879]/20 pt-3">
                  {/* Metric Highlight Pills */}
                  {entry.response.highlights.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {entry.response.highlights.map((hl, i) => (
                        <div
                          key={i}
                          className="rounded-xl border border-[#00B879]/30 bg-[#052E20]/80 px-3 py-1.5"
                        >
                          <div className="text-[9px] text-[#B9E8D1]/70 uppercase">{hl.label}</div>
                          <div className="font-display text-xs font-bold text-[#B7F36B]">
                            {hl.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Animated Data Visualization */}
                  {entry.response.chart_data?.series?.length > 0 && (
                    <div className="rounded-2xl border border-[#00B879]/25 bg-[#02120D] p-3">
                      <div className="mb-2 flex items-center justify-between text-[10px] font-semibold tracking-wider text-[#B9E8D1] uppercase">
                        <span>{entry.response.chart_data.title}</span>
                        <span className="text-[#00B879]">{entry.response.chart_data.unit}</span>
                      </div>
                      <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          {entry.response.chart_data.type === 'line' ? (
                            <LineChart data={entry.response.chart_data.series}>
                              <CartesianGrid stroke="rgba(0,184,121,0.12)" strokeDasharray="3 3" />
                              <XAxis dataKey="name" tick={{ fill: '#B9E8D1', fontSize: 10 }} />
                              <YAxis tick={{ fill: '#B9E8D1', fontSize: 10 }} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#031812',
                                  border: '1px solid rgba(0,184,121,0.4)',
                                  borderRadius: '10px',
                                  fontSize: '11px',
                                }}
                              />
                              <Line
                                type="monotone"
                                dataKey="value"
                                name={entry.response.chart_data.series[0]?.labelA ?? 'Primary'}
                                stroke="#00B879"
                                strokeWidth={2.4}
                              />
                              {entry.response.chart_data.series[0]?.secondary !== undefined && (
                                <Line
                                  type="monotone"
                                  dataKey="secondary"
                                  name={entry.response.chart_data.series[0]?.labelB ?? 'Secondary'}
                                  stroke="#38BDF8"
                                  strokeWidth={2}
                                />
                              )}
                            </LineChart>
                          ) : (
                            <BarChart data={entry.response.chart_data.series}>
                              <CartesianGrid stroke="rgba(0,184,121,0.12)" strokeDasharray="3 3" />
                              <XAxis dataKey="name" tick={{ fill: '#B9E8D1', fontSize: 10 }} />
                              <YAxis tick={{ fill: '#B9E8D1', fontSize: 10 }} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#031812',
                                  border: '1px solid rgba(0,184,121,0.4)',
                                  borderRadius: '10px',
                                  fontSize: '11px',
                                }}
                              />
                              <Bar
                                dataKey="value"
                                name={entry.response.chart_data.series[0]?.labelA ?? 'Indicator'}
                                fill="#00B879"
                                radius={[5, 5, 0, 0]}
                              />
                              {entry.response.chart_data.series[0]?.secondary !== undefined && (
                                <Bar
                                  dataKey="secondary"
                                  name={entry.response.chart_data.series[0]?.labelB ?? 'Comparison'}
                                  fill="#B7F36B"
                                  radius={[5, 5, 0, 0]}
                                />
                              )}
                            </BarChart>
                          )}
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Quick Fly-To Globe Buttons & Download Report */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {entry.response.referenced_locations.map((locId) => {
                        const loc = locations.find((l) => l.id === locId);
                        if (!loc) return null;
                        return (
                          <button
                            key={locId}
                            type="button"
                            onClick={() => onLocateOnGlobe(locId)}
                            className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#00B879]/35 bg-[#052E20]/80 px-2.5 py-1 text-[10px] font-semibold text-[#B9E8D1] transition hover:border-[#B7F36B] hover:text-[#B7F36B]"
                          >
                            <Crosshair className="h-3 w-3 text-[#00B879]" />
                            Fly to {loc.short_name}
                          </button>
                        );
                      })}
                    </div>

                    {entry.response.report && (
                      <button
                        type="button"
                        onClick={() => downloadReport(entry.response!)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#00B879]/25 px-3 py-1 text-[10px] font-bold text-[#B7F36B] ring-1 ring-[#00B879]/50 transition hover:bg-[#00B879] hover:text-[#031812]"
                      >
                        <FileText className="h-3 w-3" />
                        <span>EXPORT BRIEFING</span>
                        <Download className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <div className="text-[10px] text-[#B9E8D1]/55">
                    {entry.response.provenance_note}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#B7F36B]">
            <span className="h-2 w-2 animate-ping rounded-full bg-[#B7F36B]" />
            <span>Synthesizing multi-sensor satellite telemetry…</span>
          </div>
        )}
      </div>

      {/* Example Quick Questions + Input Box */}
      <div className="border-t border-[#00B879]/25 bg-[#031812]/90 p-3.5 sm:p-4">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {EXAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void runPrompt(prompt)}
              className="cursor-pointer rounded-full border border-[#00B879]/30 bg-[#052E20]/60 px-2.5 py-1 text-[10px] font-medium text-[#B9E8D1] transition hover:border-[#B7F36B]/60 hover:bg-[#00B879]/20 hover:text-white"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runPrompt(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask TERRA-AI about deforestation, NDVI anomalies, water loss, or compare two regions..."
            className="flex-1 rounded-xl border border-[#00B879]/35 bg-[#02120D] px-4 py-2.5 text-xs text-[#F2F7F3] placeholder-[#B9E8D1]/45 focus:border-[#B7F36B] focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00B879] to-[#B7F36B] px-4 py-2.5 text-xs font-bold text-[#031812] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ANALYZE</span>
          </button>
        </form>
      </div>
    </div>
  );
}
