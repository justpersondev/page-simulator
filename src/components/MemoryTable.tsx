import { Fragment } from "react";
import type { SimulationResult } from "../engine/types.ts";
import { displayFrame } from "../engine/types.ts";
import { resultKind, resultLabel, tagClass } from "../lab/format.ts";

function columnClass(stepNumber: number, cursor: number): string {
  if (stepNumber === cursor) return "col-current";
  if (stepNumber > cursor) return "col-future";
  return "";
}

export function MemoryTable({
  runs,
  cursor,
  onSelect,
}: {
  runs: readonly SimulationResult[];
  cursor: number;
  onSelect?: (step: number) => void;
}) {
  const sample = runs[0];
  if (!sample) return null;
  const requests = sample.steps.slice(1);

  return (
    <div className="overflow-x-auto">
      <table className="matrix">
        <thead>
          <tr>
            <th scope="col">Step</th>
            {requests.map((step) => {
              const current = step.step === cursor;
              return (
                <th key={step.step} scope="col" className={columnClass(step.step, cursor)}>
                  {onSelect ? (
                    <button
                      type="button"
                      className="step-button"
                      aria-current={current ? "step" : undefined}
                      onClick={() => onSelect(step.step)}
                    >
                      {step.step}
                      {current && <span className="block text-[10px] font-sans">Current</span>}
                    </button>
                  ) : (
                    step.step
                  )}
                </th>
              );
            })}
          </tr>
          <tr>
            <th scope="row">Page</th>
            {requests.map((step) => (
              <td key={step.step} className={`${columnClass(step.step, cursor)} font-mono`}>
                {step.page}
              </td>
            ))}
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <Fragment key={run.algorithm}>
              <tr>
                <th scope="colgroup" className="matrix-group">
                  {run.algorithm}
                  {run.algorithm === "OPTIMAL" && (
                    <span className="mt-1 block text-[10px] font-sans font-normal normal-case tracking-normal">
                      Theoretical benchmark
                    </span>
                  )}
                </th>
                {requests.map((step) => (
                  <td key={step.step} className="matrix-group" />
                ))}
              </tr>
              {run.steps[0].frames.map((_, frameIndex) => (
                <tr key={`${run.algorithm}-${frameIndex}`}>
                  <th scope="row">Frame {displayFrame(frameIndex)}</th>
                  {run.steps.slice(1).map((step) => {
                    const page = step.frames[frameIndex];
                    return (
                      <td key={step.step} className={`${columnClass(step.step, cursor)} font-mono`}>
                        {page === null ? "–" : page}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <th scope="row">Result</th>
                {run.steps.slice(1).map((step) => {
                  const kind = resultKind(step);
                  return (
                    <td key={step.step} className={columnClass(step.step, cursor)}>
                      <span className={tagClass(kind)}>{resultLabel(kind)}</span>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row">Evicted</th>
                {run.steps.slice(1).map((step) => (
                  <td
                    key={step.step}
                    className={`${columnClass(step.step, cursor)} font-mono`}
                  >
                    {step.evictedPage === null ? "–" : step.evictedPage}
                  </td>
                ))}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
