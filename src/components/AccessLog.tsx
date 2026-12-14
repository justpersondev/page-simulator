import { useEffect, useRef } from "react";
import type { SimulationResult } from "../engine/types.ts";
import { formatFrame, formatMemory, resultKind, resultLabel, tagClass } from "../lab/format.ts";
import { SectionLabel } from "./SectionLabel.tsx";

export function AccessLog({
  run,
  cursor,
  bare = false,
}: {
  run: SimulationResult;
  cursor: number;
  bare?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const row = currentRef.current;
    if (!wrap) return;
    if (!row) {
      wrap.scrollTop = 0;
      return;
    }
    const wrapRect = wrap.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    if (rowRect.top < wrapRect.top) wrap.scrollTop -= wrapRect.top - rowRect.top;
    else if (rowRect.bottom > wrapRect.bottom) wrap.scrollTop += rowRect.bottom - wrapRect.bottom;
  }, [cursor]);

  return (
    <section className="flex w-full min-w-0 flex-col">
      {!bare && (
        <div className="border-b border-line px-3 py-2">
          <SectionLabel>Memory access log</SectionLabel>
        </div>
      )}
      <div ref={wrapRef} className="log-wrap min-h-0 flex-1">
        <table className="log-table">
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Requested page</th>
              <th scope="col">Result</th>
              <th scope="col">Frame used</th>
              <th scope="col">Evicted page</th>
              <th scope="col">Memory state</th>
              <th scope="col">Explanation</th>
            </tr>
          </thead>
          <tbody>
            {run.steps.slice(1).map((step) => {
              const current = step.step === cursor;
              const kind = resultKind(step);
              return (
                <tr
                  key={step.step}
                  ref={current ? currentRef : undefined}
                  className={current ? "bg-mark" : step.step > cursor ? "log-future" : ""}
                >
                  <td className="font-mono">
                    {step.step}
                    {current && <span className="ml-1 font-sans text-[11px] font-semibold">Current</span>}
                  </td>
                  <td className="font-mono">{step.page}</td>
                  <td>
                    <span className={tagClass(kind)}>{resultLabel(kind)}</span>
                  </td>
                  <td className="font-mono">{formatFrame(step.frameIndex)}</td>
                  <td className="font-mono">{step.evictedPage === null ? "–" : step.evictedPage}</td>
                  <td className="font-mono">{formatMemory(step.frames)}</td>
                  <td>{step.explanation}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
