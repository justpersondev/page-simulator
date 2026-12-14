import { useEffect, useRef } from "react";
import { metricsUpTo } from "../engine/metrics.ts";
import { countPhrase, fewestFaultText, formatRatio, resultKind } from "../lab/format.ts";
import { playOutcome, primeSound } from "../lab/sound.ts";
import type { LabModel } from "../lab/useLab.ts";
import { Filmstrip } from "./Filmstrip.tsx";
import { MemoryTable } from "./MemoryTable.tsx";
import { PlaybackBar } from "./PlaybackBar.tsx";
import { RamRack } from "./RamRack.tsx";

export function ComparisonView({ lab }: { lab: LabModel }) {
  const scriptRuns = lab.applied.mode === "compare";
  const runs = scriptRuns ? lab.applied.runs : lab.studio;
  const best = runs ? Math.min(...runs.map((run) => run.metrics.faults)) : 0;
  const maxFaults = runs ? Math.max(...runs.map((run) => run.metrics.faults), 1) : 1;
  const cursorStep = runs?.[0]?.steps[lab.cursor] ?? runs?.[0]?.steps[0];
  const heard = useRef(lab.cursor);

  useEffect(() => {
    const from = heard.current;
    heard.current = lab.cursor;
    if (lab.cursor !== from + 1 || !runs) return;
    const steps = runs.map((run) => run.steps[lab.cursor]).filter((step) => step !== undefined);
    if (steps.length === 0 || steps.some((step) => step.result === "initial")) return;
    const kind = resultKind(steps[0]);
    if (steps.every((step) => resultKind(step) === kind)) playOutcome(kind);
  }, [lab.cursor, runs]);

  function selectStep(next: number) {
    primeSound();
    if (lab.playing) lab.play();
    lab.setCursor(next);
  }

  return (
    <div>
      <div className="dock">
        <div className="dock-row">
          <PlaybackBar lab={lab} />
        </div>
      </div>

      <div className="sheet">
        {lab.dirty && (
          <p className="dock-note">Edited. Run to apply this script. These results are the last successful run.</p>
        )}
        {scriptRuns && (
          <p className="text-[13px] text-muted">
            {lab.applied.algorithms.join(", ")} on the same {lab.applied.pages.length} pages and{" "}
            {lab.applied.frameCount} frames. Optimal is a theoretical benchmark.
          </p>
        )}

        {!scriptRuns && !runs && (
          <div className="border border-line bg-surface-2 p-4">
            <p className="text-[15px]">
              This script runs {lab.applied.algorithms.join(", ")} only. Compare it with FIFO, LRU, and Optimal
              on the same pages.
            </p>
            <button type="button" className="lab-btn mt-3" onClick={lab.compareAll} disabled={lab.dirty}>
              Compare FIFO, LRU, and Optimal
            </button>
            {lab.dirty && (
              <p className="mt-2 text-[13px] text-muted">Run the script first so the comparison matches the editor.</p>
            )}
          </div>
        )}

        {runs && cursorStep && (
          <>
            <div>
              <p className="text-lg font-semibold leading-snug">{fewestFaultText(runs)}</p>
              <p className="mt-1 text-[13px] text-muted">
                {cursorStep.step === 0
                  ? "Press Play. Each column is that algorithm's memory at the same request."
                  : `Request ${cursorStep.step}: page ${cursorStep.page}. Each column updates together.`}
              </p>
            </div>

            <section className="min-w-0" id="frame-table">
              <p className="kicker">Frame table</p>
              <p className="pane-hint">
                Each request adds one column to FIFO, LRU, and Optimal together. The frames in that column fill in order.
              </p>
              <MemoryTable runs={runs} cursor={lab.cursor} onSelect={selectStep} />
            </section>

            <div className="grid gap-4 lg:grid-cols-3">
              {runs.map((run) => {
                const step = run.steps[lab.cursor] ?? run.steps[0];
                const through = metricsUpTo(run.steps, lab.cursor);
                const fewest = run.metrics.faults === best;
                return (
                  <article key={run.algorithm} className="flex flex-col gap-3 border border-line bg-surface p-3">
                    <header className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-base font-semibold">{run.algorithm}</h2>
                      <p className="font-mono text-sm">{run.metrics.faults} faults</p>
                    </header>
                    <p className="text-[12px] text-muted">
                      Hit {formatRatio(run.metrics.hitRatio)} · Fault {formatRatio(run.metrics.faultRatio)}
                    </p>
                    <p className="min-h-5 text-[12px]">
                      {run.algorithm === "OPTIMAL" && "Theoretical benchmark. "}
                      {fewest && "Fewest faults."}
                    </p>
                    <RamRack step={step} size="compact" />
                    <p className="text-[13px] leading-snug">{step.explanation}</p>
                    <div className="h-1.5 bg-empty-bg" aria-hidden="true">
                      <div className="h-full bg-ink" style={{ width: `${(run.metrics.faults / maxFaults) * 100}%` }} />
                    </div>
                    <p className="text-[12px] text-muted">
                      {lab.cursor === 0
                        ? "Before the first request: 0 faults, 0 hits"
                        : `Through step ${lab.cursor}: ${countPhrase(through.faults, "fault")}, ${countPhrase(through.hits, "hit")}`}
                    </p>
                  </article>
                );
              })}
            </div>

            <Filmstrip run={runs[0]} cursor={lab.cursor} onSelect={selectStep} />
          </>
        )}
      </div>
    </div>
  );
}
