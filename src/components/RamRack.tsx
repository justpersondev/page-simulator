import type { RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { SimulationStep } from "../engine/types.ts";
import { displayFrame } from "../engine/types.ts";
import { framePresentation } from "../lab/format.ts";

export function RamRack({
  step,
  size = "stage",
  frameRefs,
}: {
  step: SimulationStep;
  size?: "stage" | "compact";
  frameRefs?: RefObject<(HTMLElement | null)[]>;
}) {
  const reduce = useReducedMotion();

  return (
    <div
      className={size === "stage" ? "ram-rack ram-rack-stage" : "ram-rack ram-rack-compact"}
      aria-label="Physical memory"
    >
      {step.frames.map((page, index) => {
        const state = framePresentation(step, index);
        const leaving = state.current && step.replaced && step.evictedPage !== null;
        return (
          <article
            key={index}
            ref={(node) => {
              if (frameRefs) frameRefs.current[index] = node;
            }}
            className={`ram-slot frame frame-${state.kind} ${state.current ? "frame-current" : ""}`}
          >
            {leaving && (
              <motion.span
                key={`${step.step}-leave-${step.evictedPage}`}
                className="evict-ghost"
                initial={reduce ? false : { opacity: 1, y: 8 }}
                animate={{ opacity: 0, y: -28 }}
                transition={{ duration: 0.45 }}
                aria-hidden="true"
              >
                {step.evictedPage}
              </motion.span>
            )}
            <p className="slot-index">Frame {displayFrame(index)}</p>
            <p className="page-num">
              {page === null ? (
                "–"
              ) : (
                <motion.span
                  key={`${step.step}-${index}-${page}`}
                  initial={reduce || !state.current ? false : { opacity: 0, y: state.kind === "hit" ? 0 : -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {page}
                </motion.span>
              )}
            </p>
            <p className="slot-tag">
              <span className={state.kind === "resident" ? "tag tag-resident" : `tag tag-${state.kind}`}>
                {state.label}
              </span>
            </p>
            <span className="contacts" aria-hidden="true">
              <i /><i /><i /><i /><i /><i /><i /><i />
            </span>
          </article>
        );
      })}
    </div>
  );
}
