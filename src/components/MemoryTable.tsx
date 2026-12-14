import { Fragment, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { SimulationResult } from "../engine/types.ts";
import { displayFrame } from "../engine/types.ts";
import { resultKind, resultLabel, tagClass } from "../lab/format.ts";

function columnClass(stepNumber: number, cursor: number, arriving: boolean): string {
  const current = stepNumber === cursor ? "col-current" : "";
  const arrive = arriving && stepNumber === cursor ? "col-arrive" : "";
  return `${current} ${arrive}`.trim();
}

function delay(order: number): CSSProperties | undefined {
  if (order <= 0) return undefined;
  return { animationDelay: `${order * 70}ms` };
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
  const seen = useRef(cursor);
  const [arriving, setArriving] = useState(false);
  useEffect(() => {
    const next = cursor === seen.current + 1;
    seen.current = cursor;
    setArriving(next);
  }, [cursor]);

  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    wrap.scrollLeft = wrap.scrollWidth;
  }, [cursor, runs]);

  if (!sample) return null;
  const requests = sample.steps.slice(1).filter((step) => step.step <= cursor);
  const frameCount = sample.steps[0].frames.length;

  if (requests.length === 0) {
    return <p className="pane-hint">No column yet. Each request adds one, and the frames in that column fill in order.</p>;
  }

  return (
    <div ref={wrapRef} className="overflow-x-auto">
      <table className="matrix">
        <thead>
          <tr>
            <th scope="col">Step</th>
            {requests.map((step) => {
              const current = step.step === cursor;
              return (
                <th key={step.step} scope="col" className={columnClass(step.step, cursor, arriving)}>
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
              <td key={step.step} className={`${columnClass(step.step, cursor, arriving)} font-mono`}>
                {step.page}
              </td>
            ))}
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => {
            const columns = run.steps.filter((step) => step.step > 0 && step.step <= cursor);
            return (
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
                  {columns.map((step) => {
                    const page = step.frames[frameIndex];
                    return (
                      <td
                        key={step.step}
                        className={`${columnClass(step.step, cursor, arriving)} font-mono`}
                        style={step.step === cursor ? delay(frameIndex + 1) : undefined}
                      >
                        {page === null ? "–" : page}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <th scope="row">Result</th>
                {columns.map((step) => {
                  const kind = resultKind(step);
                  return (
                    <td
                      key={step.step}
                      className={columnClass(step.step, cursor, arriving)}
                      style={step.step === cursor ? delay(frameCount + 1) : undefined}
                    >
                      <span className={tagClass(kind)}>{resultLabel(kind)}</span>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row">Evicted</th>
                {columns.map((step) => (
                  <td
                    key={step.step}
                    className={`${columnClass(step.step, cursor, arriving)} font-mono`}
                    style={step.step === cursor ? delay(frameCount + 2) : undefined}
                  >
                    {step.evictedPage === null ? "–" : step.evictedPage}
                  </td>
                ))}
              </tr>
            </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
