import { motion, useReducedMotion } from "framer-motion";
import type { AlgorithmName, SimulationStep } from "../../engine/types.ts";
import { formatMemory, narration, resultKind, travelNarration } from "../../lab/format.ts";

export function EventCard({
  step,
  previous,
  algorithm,
  traveling,
}: {
  step: SimulationStep;
  previous: SimulationStep;
  algorithm: AlgorithmName;
  traveling: boolean;
}) {
  const reduce = useReducedMotion();
  const kind = traveling ? "start" : resultKind(step);
  const lines = traveling ? travelNarration(step) : narration(step, algorithm);
  const memory = traveling ? previous.frames : step.frames;

  return (
    <motion.aside
      key={`${algorithm}-${step.step}-${traveling ? "go" : "set"}`}
      className={`event-card event-${traveling ? "start" : kind}`}
      aria-live="polite"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <p className="event-kicker">{lines.title}</p>
      <div className="event-body">
        <p className="kicker">{traveling ? "Watch" : "What to say"}</p>
        <p className="event-copy">{lines.say}</p>
        <p className="event-note">{lines.note}</p>
        <p className="event-memory">
          {traveling ? "RAM before" : "RAM now"} <span className="font-mono">{formatMemory(memory)}</span>
        </p>
      </div>
    </motion.aside>
  );
}
