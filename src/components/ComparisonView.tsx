import { metricsUpTo } from "../engine/metrics.ts";
import { countPhrase, fewestFaultText, formatRatio } from "../lab/format.ts";
import type { LabModel } from "../lab/useLab.ts";
import { MemoryTable } from "./MemoryTable.tsx";
import { PlaybackBar } from "./PlaybackBar.tsx";
import { SectionLabel } from "./SectionLabel.tsx";

export function ComparisonView({ lab }: { lab: LabModel }) {
  const scriptRuns = lab.applied.mode === "compare";
  const runs = scriptRuns ? lab.applied.runs : lab.studio;
  const best = runs ? Math.min(...runs.map((run) => run.metrics.faults)) : 0;
  const maxFaults = runs ? Math.max(...runs.map((run) => run.metrics.faults), 1) : 1;

  return (
    <div className="h-full overflow-auto p-3">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <SectionLabel>Algorithm comparison</SectionLabel>
          <p className="mt-1 max-w-3xl text-[13px] text-muted">
            Totals below are for the full reference string. The highlighted column is the step
            being inspected. Optimal is a theoretical benchmark, not a practical replacement policy.
          </p>
        </div>
        <PlaybackBar lab={lab} />
      </div>

      {scriptRuns && (
        <p className="mb-3 text-[13px]">
          The script compares {lab.applied.algorithms.join(", ")} on {lab.applied.pages.length} pages
          and {lab.applied.frameCount} frames.
        </p>
      )}

      {!scriptRuns && !runs && (
        <div className="border border-line bg-surface-2 p-3">
          <p className="text-[13px]">
            The current script runs {lab.applied.algorithms.join(", ")} only. This view can run FIFO,
            LRU, and Optimal on the same pages and frame count.
          </p>
          <button type="button" className="lab-btn mt-3" onClick={lab.compareAll} disabled={lab.dirty}>
            Compare FIFO, LRU, and Optimal
          </button>
          {lab.dirty && (
            <p className="mt-2 text-[13px] text-muted">Run the script first so the comparison matches the editor.</p>
          )}
        </div>
      )}

      {!scriptRuns && runs && (
        <p className="mb-3 text-[13px]">
          FIFO, LRU, and Optimal on the last successful script: {lab.applied.pages.length} pages,{" "}
          {lab.applied.frameCount} frames. The editor command is still {lab.applied.algorithms.join(", ")}.
        </p>
      )}

      {runs && (
        <div className="space-y-4">
          <p className="text-[13px] font-semibold">{fewestFaultText(runs)}</p>
          <div className="grid gap-3 lg:grid-cols-3">
            {runs.map((run) => {
              const through = metricsUpTo(run.steps, lab.cursor);
              const fewest = run.metrics.faults === best;
              return (
                <article key={run.algorithm} className="border border-line bg-surface-2 p-3">
                  <h3 className="text-sm font-semibold">{run.algorithm}</h3>
                  {run.algorithm === "OPTIMAL" && (
                    <p className="mt-1 text-[12px]">Theoretical benchmark</p>
                  )}
                  {fewest && <p className="mt-1 text-[12px] font-semibold">Fewest faults</p>}
                  <p className="mt-2 font-mono text-[13px]">
                    {run.metrics.faults} faults · {run.metrics.hits} hits
                  </p>
                  <p className="font-mono text-[12px] text-muted">
                    Hit {formatRatio(run.metrics.hitRatio)} · Fault {formatRatio(run.metrics.faultRatio)}
                  </p>
                  <div className="mt-2 h-2 border border-line-soft bg-empty-bg" aria-hidden="true">
                    <div
                      className="h-full bg-ink"
                      style={{ width: `${(run.metrics.faults / maxFaults) * 100}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[12px] text-muted">
                    {lab.cursor === 0
                      ? "Before the first request: 0 faults, 0 hits"
                      : `Through step ${lab.cursor}: ${countPhrase(through.faults, "fault")}, ${countPhrase(through.hits, "hit")}`}
                  </p>
                </article>
              );
            })}
          </div>

          <div>
            <SectionLabel>Aligned timeline</SectionLabel>
            <div className="mt-2">
              <MemoryTable
                runs={runs}
                cursor={lab.cursor}
                onSelect={(next) => {
                  if (lab.playing) lab.play();
                  lab.setCursor(next);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
