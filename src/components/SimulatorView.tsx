import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { runSimulation } from "../engine/simulator.ts";
import { metricsUpTo } from "../engine/metrics.ts";
import { BELADY_PAGES } from "../engine/sequences.ts";
import { EXAMPLES } from "../pagescript/examples.ts";
import type { ExampleId } from "../pagescript/examples.ts";
import { beladySummary } from "../lab/format.ts";
import type { LabModel } from "../lab/useLab.ts";
import { ScriptEditor } from "../editor/ScriptEditor.tsx";
import { AccessLog } from "./AccessLog.tsx";
import { EventCard } from "./EventCard.tsx";
import { Filmstrip } from "./Filmstrip.tsx";
import { MemoryTable } from "./MemoryTable.tsx";
import { PlaybackBar } from "./PlaybackBar.tsx";
import { RamRack } from "./RamRack.tsx";
import { StatisticsBar } from "./StatisticsBar.tsx";

export function SimulatorView({
  lab,
  onLoadExample,
}: {
  lab: LabModel;
  onLoadExample: (id: ExampleId) => void;
}) {
  const reduce = useReducedMotion();
  const step = lab.activeRun.steps[lab.cursor] ?? lab.activeRun.steps[0];
  const metrics = metricsUpTo(lab.activeRun.steps, lab.cursor);
  const selectedExample = EXAMPLES.find((example) => example.script === lab.script)?.id ?? "";
  const fourFrames = useMemo(
    () => (lab.showBelady ? runSimulation(BELADY_PAGES, 4, "FIFO") : null),
    [lab.showBelady],
  );

  const caption = lab.cursor === 0
    ? "Before the first request"
    : `Through step ${lab.cursor} of ${lab.activeRun.pages.length}`;

  function selectStep(next: number) {
    if (lab.playing) lab.play();
    lab.setCursor(next);
  }

  return (
    <div>
      <div className="dock">
        <div className="dock-row">
          <select
            aria-label="Examples"
            className="lab-select"
            value={selectedExample}
            onChange={(event) => {
              const id = event.target.value;
              if (id === "basic-fifo" || id === "comparison" || id === "belady") onLoadExample(id);
            }}
          >
            <option value="">Examples</option>
            {EXAMPLES.map((example) => (
              <option key={example.id} value={example.id}>
                {example.label}
              </option>
            ))}
          </select>
          {lab.applied.algorithms.length > 1 && (
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Algorithm on stage">
              {lab.applied.algorithms.map((algorithm) => (
                <button
                  key={algorithm}
                  type="button"
                  className={algorithm === lab.active ? "lab-btn lab-btn-active" : "lab-btn"}
                  aria-pressed={algorithm === lab.active}
                  onClick={() => lab.setActive(algorithm)}
                >
                  {algorithm}
                </button>
              ))}
            </div>
          )}
          <PlaybackBar lab={lab} />
        </div>
        {(lab.error || lab.dirty) && (
          <p className={lab.error ? "dock-note dock-note-error" : "dock-note"} role={lab.error ? "alert" : undefined}>
            {lab.error ? lab.error.message : "Edited. Run to apply this script."}
          </p>
        )}
      </div>

      <div className="sheet">
        <section className="stage" aria-label="Memory playback">
          <div className="request-plate">
            <p className="kicker">{lab.active}</p>
            <motion.p
              key={`${lab.active}-${step.step}`}
              className="page-token"
              initial={reduce ? false : { opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              {step.page === null ? "–" : step.page}
            </motion.p>
            <p className="text-[12px] text-muted">
              {step.step === 0 ? "Waiting" : `Step ${step.step} of ${lab.activeRun.pages.length}`}
            </p>
            <p className="text-[12px] text-muted">{lab.activeRun.frameCount} frames</p>
          </div>
          <RamRack step={step} />
          <EventCard step={step} />
        </section>

        <ul className="flex flex-wrap gap-2" aria-label="Color legend">
          <li className="tag tag-hit">Hit</li>
          <li className="tag tag-fault">Fault, empty frame</li>
          <li className="tag tag-replace">Replaced</li>
          <li className="tag tag-empty">Empty</li>
        </ul>

        <Filmstrip run={lab.activeRun} cursor={lab.cursor} onSelect={selectStep} />
        <StatisticsBar metrics={metrics} caption={caption} />

        {fourFrames && (
          <aside className="border border-line bg-surface-2 p-4">
            <p className="kicker">Belady's anomaly</p>
            <p className="mt-2 text-[15px] leading-snug">
              {beladySummary(lab.activeRun.metrics.faults, fourFrames.metrics.faults)}
            </p>
            <p className="mt-2 font-mono text-[13px] text-muted">
              3 frames · {lab.activeRun.metrics.faults} faults · 4 frames · {fourFrames.metrics.faults} faults
            </p>
          </aside>
        )}

        <details className="fold">
          <summary>Script</summary>
          <div className="fold-body">
            <div className="h-56 min-w-0">
              <ScriptEditor
                value={lab.script}
                errorLine={lab.error?.line ?? null}
                onChange={lab.setScript}
                onRun={lab.run}
              />
            </div>
            <p className="border-t border-line-soft px-3 py-2 text-[12px] text-muted">
              Ctrl+Enter or Cmd+Enter runs the script.
            </p>
          </div>
        </details>

        <details className="fold">
          <summary>Frame table</summary>
          <div className="fold-body">
            <MemoryTable runs={[lab.activeRun]} cursor={lab.cursor} onSelect={selectStep} />
          </div>
        </details>

        <details className="fold">
          <summary>Access log</summary>
          <div className="fold-body fold-log">
            <AccessLog run={lab.activeRun} cursor={lab.cursor} bare />
          </div>
        </details>
      </div>
    </div>
  );
}
