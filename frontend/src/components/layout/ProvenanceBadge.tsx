import type { DataProvenance } from '../../types/terrawatch';

interface ProvenanceBadgeProps {
  provenance: DataProvenance;
  compact?: boolean;
}

const CONFIG: Record<
  DataProvenance,
  { label: string; short: string; classes: string; dot: string }
> = {
  observed: {
    label: 'Observed Satellite Data',
    short: 'OBSERVED',
    classes: 'border-[#00B879]/45 bg-[#00B879]/12 text-[#B9E8D1]',
    dot: 'bg-[#00B879]',
  },
  processed_estimate: {
    label: 'Processed Satellite Estimate',
    short: 'PROCESSED EST.',
    classes: 'border-[#B7F36B]/40 bg-[#B7F36B]/10 text-[#B7F36B]',
    dot: 'bg-[#B7F36B]',
  },
  simulated_demo: {
    label: 'Simulated / Projected Demo',
    short: 'SIMULATED DEMO',
    classes: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
    dot: 'bg-amber-400',
  },
};

export function ProvenanceBadge({ provenance, compact = false }: ProvenanceBadgeProps) {
  const cfg = CONFIG[provenance] ?? CONFIG.processed_estimate;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wider uppercase ${cfg.classes}`}
      title={cfg.label}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {compact ? cfg.short : cfg.label}
    </span>
  );
}
