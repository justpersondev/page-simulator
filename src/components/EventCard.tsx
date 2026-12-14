import { motion, useReducedMotion } from "framer-motion";
import type { AlgorithmName, SimulationStep } from "../engine/types.ts";
import { formatMemory, narration, resultKind } from "../lab/format.ts";

export function EventCard({
  step,
  algorithm,
}: {
  step: SimulationStep;
  algorithm: AlgorithmName;
}) {
  const reduce = useReducedMotion();
  const kind = resultKind(step);
  const lines = narration(step, algorithm);

  return (
    <motion.aside
      key={`${algorithm}-${step.step}`}
      className={`event-card event-${kind}`}
      aria-live="polite"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <p className="event-kicker">{lines.title}</p>
      <div className="event-body">
        <p className="kicker">What to say</p>
        <p className="event-copy">{lines.say}</p>
        <p className="event-note">{lines.note}</p>
        <p className="event-memory">
          RAM now <span className="font-mono">{formatMemory(step.frames)}</span>
        </p>
      </div>
    </motion.aside>
  );
}
