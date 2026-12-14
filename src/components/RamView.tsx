import { motion, useReducedMotion } from "framer-motion";
import type { SimulationStep } from "../engine/types.ts";
import { displayFrame } from "../engine/types.ts";
import { framePresentation, tagClass } from "../lab/format.ts";
import { SectionLabel } from "./SectionLabel.tsx";

export function RamView({ step }: { step: SimulationStep }) {
  const reduce = useReducedMotion();

  return (
    <section>
      <SectionLabel>Physical RAM</SectionLabel>
      <div
        className="mt-2 grid gap-2"
        style={{ gridTemplateColumns: `repeat(${Math.min(step.frames.length, 5)}, minmax(0, 1fr))` }}
      >
        {step.frames.map((page, index) => {
          const state = framePresentation(step, index);
          return (
            <article key={index} className={`frame frame-${state.kind} ${state.current ? "frame-current" : ""}`}>
              <p className="text-[11px] text-muted">Frame {displayFrame(index)}</p>
              <p className="font-mono text-xl leading-tight">
                {page === null ? (
                  "–"
                ) : (
                  <motion.span
                    key={`${step.step}-${index}-${page}`}
                    initial={reduce || !state.current ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                  >
                    {page}
                  </motion.span>
                )}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-1">
                <span className={tagClass(state.kind)}>{state.label}</span>
                {state.current && <span className="text-[11px] font-semibold">Current</span>}
              </p>
            </article>
          );
        })}
      </div>
      <p className="mt-3 border border-line-soft bg-surface-2 px-2 py-2 text-[13px]" aria-live="polite">
        {step.explanation}
      </p>
      <p className="mt-2 text-[13px]">
        Evicted page:{" "}
        <span className="font-mono">
          {step.evictedPage === null ? (
            "none"
          ) : (
            <motion.span
              key={`${step.step}-out-${step.evictedPage}`}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.16 }}
            >
              {step.evictedPage}
            </motion.span>
          )}
        </span>
      </p>
    </section>
  );
}
