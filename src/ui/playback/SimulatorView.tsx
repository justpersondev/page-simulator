import { useMemo, useState } from "react";
import { runSimulation } from "../../engine/simulator.ts";
import { metricsUpTo } from "../../engine/metrics.ts";
import { BELADY_PAGES } from "../../engine/sequences.ts";
import { EXAMPLES } from "../../pagescript/examples.ts";
import type { ExampleId } from "../../pagescript/examples.ts";
import { beladySummary } from "../../lab/format.ts";
import { primeSound } from "../../lab/sound.ts";
import type { LabModel } from "../../lab/useLab.ts";
import { ScriptEditor } from "../editor/ScriptEditor.tsx";
import { AccessLog } from "./AccessLog.tsx";
import { ArrivalBoard } from "./ArrivalBoard.tsx";
import { EventCard } from "./EventCard.tsx";
import { Filmstrip } from "../shared/Filmstrip.tsx";
import { MemoryTable } from "../shared/MemoryTable.tsx";
import { PlaybackBar } from "../shared/PlaybackBar.tsx";
import { SectionLabel } from "../shared/SectionLabel.tsx";
import { StatisticsBar } from "./StatisticsBar.tsx";

export function SimulatorView({
  lab,
  onLoadExample,
}: {
  lab: LabModel;
  onLoadExample: (id: ExampleId) => void;
}) {
  const steps = lab.activeRun.steps;
  const step = steps[lab.cursor] ?? steps[0];
  const previous = steps[Math.max(0, lab.cursor - 1)] ?? step;
  const metrics = metricsUpTo(lab.activeRun.steps, lab.cursor);
  const selectedExample = lab.exampleId;
  const [traveling, setTraveling] = useState(false);
  const fourFrames = useMemo(
    () => (lab.showBelady ? runSimulation(BELADY_PAGES, 4, "FIFO") : null),
    [lab.showBelady],
  );

  const caption = lab.cursor === 0
    ? "Before the first request"
    : `Through step ${lab.cursor} of ${lab.activeRun.pages.length}`;

  function selectStep(next: number) {
    primeSound();
    if (lab.playing) lab.play();
    lab.setCursor(next);
  }

  return (
    <div>
      <div className="dock">
        <div className="dock-row">
          <select
            aria-label="Examples"
            className="lab-select example-select"
            value={selectedExample}
            onChange={(event) => {
              const id = event.target.value;
              if (EXAMPLES.some((example) => example.id === id)) onLoadExample(id as ExampleId);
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

      <div className="studio">
        <aside className="editor-pane">
          <SectionLabel>Script</SectionLabel>
          <div className="editor-box">
            <ScriptEditor
              value={lab.script}
              errorLine={lab.error?.line ?? null}
              activePageIndex={lab.dirty || lab.cursor === 0 ? null : lab.cursor - 1}
              onChange={lab.setScript}
              onRun={lab.run}
            />
          </div>
          <p className="pane-hint">
            {lab.cursor === 0
              ? "Press Play. The current page number lights up in the script."
              : "The yellow number is the request on screen. Ctrl+Enter runs the script."}
          </p>
        </aside>

        <div className="stage-pane">
          <ArrivalBoard
            step={step}
            previous={previous}
            speedMs={lab.speedMs}
            algorithm={lab.active}
            onTraveling={setTraveling}
          />
          <section className="min-w-0" id="frame-table">
            <SectionLabel>Frame table</SectionLabel>
            <p className="pane-hint">
              Each request adds one column. Inside that column, frame 1 fills, then frame 2, then the rest. Later requests are not shown yet.
            </p>
            <MemoryTable runs={[lab.activeRun]} cursor={lab.cursor} onSelect={selectStep} />
          </section>

          <Filmstrip run={lab.activeRun} cursor={lab.cursor} onSelect={selectStep} />

          <EventCard step={step} previous={previous} algorithm={lab.active} traveling={traveling} />

          <ul className="flex flex-wrap gap-2" aria-label="Color legend">
            <li className="tag tag-hit">Hit</li>
            <li className="tag tag-fault">Fault, empty frame</li>
            <li className="tag tag-replace">Replaced</li>
            <li className="tag tag-empty">Empty</li>
          </ul>
          <StatisticsBar metrics={metrics} caption={caption} />

          {fourFrames && !lab.dirty && (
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

        </div>

        <aside className="log-pane">
          <SectionLabel>Access log</SectionLabel>
          <p className="pane-hint">
            {lab.cursor === 0
              ? "Empty until the first request."
              : `Showing step 1 through ${lab.cursor}.`}
          </p>
          <AccessLog run={lab.activeRun} cursor={lab.cursor} />
        </aside>
      </div>
    </div>
  );
}
