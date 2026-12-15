import { useEffect, useRef } from "react";
import type { SimulationResult } from "../engine/types.ts";
import { metricsUpTo } from "../engine/metrics.ts";
import { countPhrase, fewestFaultText, formatRatio, resultKind } from "../session/labels.ts";
import { playOutcome, primeSound } from "../session/sound.ts";
import type { Session } from "../session/useSession.ts";
import { PlaybackBar } from "../playback/PlaybackBar.tsx";
import { Filmstrip } from "../screen/Filmstrip.tsx";
import { MemoryTable } from "../screen/MemoryTable.tsx";
import { RamRack } from "../screen/RamRack.tsx";

function rankByFaults(runs: readonly SimulationResult[]) {
  const sorted = runs
    .map((run, index) => ({ run, index }))
    .sort((a, b) => a.run.metrics.faults - b.run.metrics.faults || a.index - b.index);
  const faults = sorted.map((entry) => entry.run.metrics.faults);
  return sorted.map((entry, index) => ({
    run: entry.run,
    rank: new Set(faults.slice(0, index + 1)).size,
  }));
}

export function ComparisonView({ lab }: { lab: Session }) {
  const scriptRuns = lab.applied.mode === "compare";
  const runs = scriptRuns ? lab.applied.runs : lab.comparisonRuns;
  const best = runs ? Math.min(...runs.map((run) => run.metrics.faults)) : 0;
  const maxFaults = runs ? Math.max(...runs.map((run) => run.metrics.faults), 1) : 1;
  const ranked = runs ? rankByFaults(runs) : [];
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
                Ranked by faults over the full reference string. Fewer faults is better.
                {cursorStep.step === 0
                  ? " Press Play to watch the same request in every memory."
                  : ` Request ${cursorStep.step} is page ${cursorStep.page}.`}
              </p>
            </div>

            <ol className="rank-list" aria-label="Ranking by page faults">
              {ranked.map(({ run, rank }) => {
                const winner = run.metrics.faults === best;
                return (
                  <li key={run.algorithm} className={winner ? "rank-row rank-row-best" : "rank-row"}>
                    <span className="rank-place">{rank}</span>
                    <span className="rank-name">
                      {run.algorithm}
                      {winner && <span className="tag tag-hit">Best</span>}
                      {run.algorithm === "OPTIMAL" && <span className="rank-note">Theoretical benchmark</span>}
                    </span>
                    <span className="rank-metric">
                      <span className="rank-figure">{run.metrics.faults}</span>
                      <span className="rank-label">Faults</span>
                    </span>
                    <span className="rank-metric">
                      <span className="rank-figure">{formatRatio(run.metrics.hitRatio)}</span>
                      <span className="rank-label">Hit ratio</span>
                    </span>
                    <span className="rank-metric">
                      <span className="rank-figure">{formatRatio(run.metrics.faultRatio)}</span>
                      <span className="rank-label">Fault ratio</span>
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="grid gap-4 lg:grid-cols-3">
              {ranked.map(({ run, rank }) => {
                const step = run.steps[lab.cursor] ?? run.steps[0];
                const through = metricsUpTo(run.steps, lab.cursor);
                const winner = run.metrics.faults === best;
                return (
                  <article
                    key={run.algorithm}
                    className={winner ? "compare-card compare-card-best" : "compare-card"}
                  >
                    <header className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 text-base font-semibold">
                        <span className="rank-place">{rank}</span>
                        {run.algorithm}
                      </h2>
                      {winner && <span className="tag tag-hit">Best</span>}
                    </header>
                    <dl className="compare-metrics">
                      <div>
                        <dt>Faults</dt>
                        <dd>{run.metrics.faults}</dd>
                      </div>
                      <div>
                        <dt>Hits</dt>
                        <dd>{run.metrics.hits}</dd>
                      </div>
                      <div>
                        <dt>Hit ratio</dt>
                        <dd>{formatRatio(run.metrics.hitRatio)}</dd>
                      </div>
                      <div>
                        <dt>Fault ratio</dt>
                        <dd>{formatRatio(run.metrics.faultRatio)}</dd>
                      </div>
                    </dl>
                    <p className="min-h-5 text-[12px]">
                      {run.algorithm === "OPTIMAL" && "Theoretical benchmark. "}
                      {winner ? "Fewest faults over the full string." : `${countPhrase(run.metrics.faults - best, "more fault")} than the best.`}
                    </p>
                    <div className="h-2 border border-line-soft bg-empty-bg" aria-hidden="true">
                      <div
                        className={winner ? "h-full bg-hit" : "h-full bg-ink"}
                        style={{ width: `${(run.metrics.faults / maxFaults) * 100}%` }}
                      />
                    </div>
                    <RamRack step={step} size="compact" />
                    <p className="text-[13px] leading-snug">{step.explanation}</p>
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

            <section className="min-w-0" id="frame-table">
              <p className="kicker">Frame table</p>
              <p className="pane-hint">
                Each request adds one column to FIFO, LRU, and Optimal together. The frames in that column fill in order.
              </p>
              <MemoryTable runs={runs} cursor={lab.cursor} onSelect={selectStep} />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
