import type { RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { SimulationStep } from "../../engine/types.ts";
import { displayFrame } from "../../engine/types.ts";
import { framePresentation } from "../../lab/format.ts";

export function RamRack({
  step,
  size = "stage",
  frameRefs,
  hold = false,
  ghost = true,
  blankIndex = null,
}: {
  step: SimulationStep;
  size?: "stage" | "compact";
  frameRefs?: RefObject<(HTMLElement | null)[]>;
  /** Keep the previous memory still while a page is in flight. */
  hold?: boolean;
  /** Draw the small leaving number. The stage draws its own. */
  ghost?: boolean;
  /** Hide this frame's page while the leaving chip carries it. */
  blankIndex?: number | null;
}) {
  const reduce = useReducedMotion();

  return (
    <div
      className={size === "stage" ? "ram-rack ram-rack-stage" : "ram-rack ram-rack-compact"}
      aria-label="Physical memory"
    >
      {step.frames.map((page, index) => {
        const blank = blankIndex === index;
        const state = blank
          ? { kind: "empty" as const, label: "Empty", current: false }
          : framePresentation(step, index);
        const leaving = state.current && step.replaced && step.evictedPage !== null;
        const pageShown = blank ? null : page;
        return (
          <article
            key={index}
            ref={(node) => {
              if (frameRefs) frameRefs.current[index] = node;
            }}
            className={`ram-slot frame frame-${state.kind} ${state.current ? "frame-current" : ""}`}
          >
            {ghost && !hold && leaving && (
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
              {pageShown === null ? (
                "–"
              ) : (
                <motion.span
                  key={`${index}-${pageShown}`}
                  initial={reduce || hold || !state.current ? false : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.16 }}
                >
                  {pageShown}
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
