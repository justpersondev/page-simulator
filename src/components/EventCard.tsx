import { motion, useReducedMotion } from "framer-motion";
import type { SimulationStep } from "../engine/types.ts";
import { displayFrame } from "../engine/types.ts";
import { resultKind } from "../lab/format.ts";

function titleFor(step: SimulationStep): string {
  const kind = resultKind(step);
  if (kind === "hit") return "Hit";
  if (kind === "replace") return "Fault with eviction";
  if (kind === "fault") return "Fault into an empty frame";
  return "Memory is empty";
}

export function EventCard({ step }: { step: SimulationStep }) {
  const reduce = useReducedMotion();
  const kind = resultKind(step);

  return (
    <motion.aside
      key={step.step}
      className={`event-card event-${kind}`}
      aria-live="polite"
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <p className="event-kicker">{titleFor(step)}</p>
      <p className="event-copy">{step.explanation}</p>
      <dl className="event-facts">
        <div>
          <dt>Frame</dt>
          <dd>{step.frameIndex === null ? "–" : displayFrame(step.frameIndex)}</dd>
        </div>
        <div>
          <dt>Evicted</dt>
          <dd>{step.evictedPage === null ? "none" : step.evictedPage}</dd>
        </div>
      </dl>
    </motion.aside>
  );
}
