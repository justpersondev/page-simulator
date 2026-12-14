import type { SimulationMetrics } from "../engine/types.ts";
import { formatRatio } from "../lab/format.ts";

export function StatisticsBar({
  metrics,
  caption,
}: {
  metrics: SimulationMetrics;
  caption: string;
}) {
  const items = [
    ["Requests", String(metrics.requests)],
    ["Hits", String(metrics.hits)],
    ["Faults", String(metrics.faults)],
    ["Hit ratio", formatRatio(metrics.hitRatio)],
    ["Fault ratio", formatRatio(metrics.faultRatio)],
  ];

  return (
    <div>
      <p className="text-[12px] text-muted">{caption}</p>
      <dl className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {items.map(([label, value]) => (
          <div key={label} className="border border-line-soft bg-surface-2 px-2 py-1">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</dt>
            <dd className="font-mono text-base">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
