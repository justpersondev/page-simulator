import { useMemo } from "react";
import { runSimulation } from "../engine/simulator.ts";
import { metricsUpTo } from "../engine/metrics.ts";
import { BELADY_PAGES } from "../engine/sequences.ts";
import { EXAMPLES } from "../pagescript/examples.ts";
import type { ExampleId } from "../pagescript/examples.ts";
import { beladySummary } from "../lab/format.ts";
import type { LabModel } from "../lab/useLab.ts";
import { ScriptEditor } from "../editor/ScriptEditor.tsx";
import { AccessLog } from "./AccessLog.tsx";
import { MemoryTable } from "./MemoryTable.tsx";
import { PlaybackBar } from "./PlaybackBar.tsx";
import { RamView } from "./RamView.tsx";
import { SectionLabel } from "./SectionLabel.tsx";
import { StatisticsBar } from "./StatisticsBar.tsx";

export function SimulatorView({
  lab,
  onLoadExample,
}: {
  lab: LabModel;
  onLoadExample: (id: ExampleId) => void;
}) {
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

  return (
    <div className="flex min-h-[40rem] w-full min-w-0 flex-col lg:h-full lg:min-h-0">
      <div className="grid min-h-0 w-full min-w-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)_13.5rem]">
        <section className="flex min-h-[22rem] w-full min-w-0 flex-col border-b border-line lg:min-h-0 lg:border-r lg:border-b-0">
          <div className="flex w-full min-w-0 flex-col gap-2 border-b border-line px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <SectionLabel>Script editor</SectionLabel>
              <select
                aria-label="Examples"
                className="lab-select"
                value={selectedExample}
                onChange={(event) => {
                  const id = event.target.value;
                  if (id === "basic-fifo" || id === "comparison" || id === "belady") {
                    onLoadExample(id);
                  }
                }}
              >
                <option value="">Examples</option>
                {EXAMPLES.map((example) => (
                  <option key={example.id} value={example.id}>
                    {example.label}
                  </option>
                ))}
              </select>
            </div>
            <PlaybackBar lab={lab} />
          </div>
          <div className="min-h-48 w-full min-w-0 flex-1 overflow-hidden">
            <ScriptEditor
              value={lab.script}
              errorLine={lab.error?.line ?? null}
              onChange={lab.setScript}
              onRun={lab.run}
            />
          </div>
          <p className={`border-t border-line px-3 py-2 text-[13px] ${lab.error ? "bg-replace-bg text-replace" : "text-muted"}`}>
            {lab.error
              ? lab.error.message
              : lab.dirty
                ? "Edited. Run to apply this script."
                : "Ctrl+Enter or Cmd+Enter runs the script."}
          </p>
        </section>

        <section className="min-h-0 w-full min-w-0 space-y-4 overflow-auto border-b border-line p-3">
          <ul className="flex flex-wrap gap-2" aria-label="Color legend">
            <li className="tag tag-hit">Hit</li>
            <li className="tag tag-fault">Fault, empty frame</li>
            <li className="tag tag-replace">Replaced</li>
            <li className="tag tag-empty">Empty</li>
          </ul>

          {lab.applied.algorithms.length > 1 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[12px] text-muted">Showing</span>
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

          <StatisticsBar metrics={metrics} caption={caption} />

          {fourFrames && (
            <div className="border border-line bg-surface-2 p-3">
              <SectionLabel>Belady's anomaly</SectionLabel>
              <p className="mt-2 text-[13px]">
                {beladySummary(lab.activeRun.metrics.faults, fourFrames.metrics.faults)}
              </p>
              <p className="mt-1 text-[12px] text-muted">
                Full-run totals. Playback below follows the 3-frame script.
              </p>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-[13px]">
                <div className="border border-line-soft px-2 py-1">
                  <dt>3 frames</dt>
                  <dd className="font-mono">{lab.activeRun.metrics.faults} faults</dd>
                </div>
                <div className="border border-line-soft px-2 py-1">
                  <dt>4 frames</dt>
                  <dd className="font-mono">{fourFrames.metrics.faults} faults</dd>
                </div>
              </dl>
            </div>
          )}

          <RamView step={step} />

          <div>
            <SectionLabel>Page reference timeline</SectionLabel>
            <div className="mt-2">
              <MemoryTable
                runs={[lab.activeRun]}
                cursor={lab.cursor}
                onSelect={(next) => {
                  if (lab.playing) lab.play();
                  lab.setCursor(next);
                }}
              />
            </div>
          </div>
        </section>

        <section className="min-h-48 w-full min-w-0 lg:col-span-2 lg:min-h-0">
          <AccessLog run={lab.activeRun} cursor={lab.cursor} />
        </section>
      </div>
    </div>
  );
}
