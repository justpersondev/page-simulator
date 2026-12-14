import { useEffect, useRef } from "react";
import type { SimulationResult } from "../../engine/types.ts";

export function Filmstrip({
  run,
  cursor,
  onSelect,
}: {
  run: SimulationResult;
  cursor: number;
  onSelect: (step: number) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLButtonElement>(null);
  const last = Math.max(run.steps.length - 1, 1);
  const progress = Math.round((cursor / last) * 100);

  useEffect(() => {
    const wrap = wrapRef.current;
    const chip = currentRef.current;
    if (!wrap || !chip) return;
    const left = chip.offsetLeft - wrap.clientWidth / 2 + chip.clientWidth / 2;
    wrap.scrollTo({ left: Math.max(0, left) });
  }, [cursor, run]);

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Reference string</p>
        <p className="font-mono text-[12px] text-muted">{progress}%</p>
      </div>
      <div ref={wrapRef} className="film">
        {run.steps.map((step) => {
          const current = step.step === cursor;
          const future = step.step > cursor;
          return (
            <button
              key={step.step}
              ref={current ? currentRef : undefined}
              type="button"
              className={`film-chip ${current ? "current" : ""} ${future ? "future" : ""}`}
              aria-current={current ? "step" : undefined}
              onClick={() => onSelect(step.step)}
            >
              <span className="film-step">{step.step === 0 ? "Start" : step.step}</span>
              <span className="film-page">{step.page === null ? "–" : step.page}</span>
            </button>
          );
        })}
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
