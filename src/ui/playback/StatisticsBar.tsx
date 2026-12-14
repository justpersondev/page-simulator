import type { SimulationMetrics } from "../../engine/types.ts";
import { formatRatio } from "../../lab/format.ts";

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
      <p className="mb-2 text-[12px] text-muted">{caption}</p>
      <dl className="stat-line">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
