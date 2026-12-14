import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { SimulationResult } from "../../engine/types.ts";
import { resultKind, resultLabel, tagClass } from "../../lab/format.ts";

export function AccessLog({ run, cursor }: { run: SimulationResult; cursor: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const visible = run.steps.filter((step) => step.step > 0 && step.step <= cursor);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    wrap.scrollTop = wrap.scrollHeight;
  }, [cursor, run]);

  return (
    <div ref={wrapRef} className="side-log" aria-live="polite">
      {visible.length === 0 ? (
        <p className="side-log-empty">The log starts empty. Each request adds one line as it arrives.</p>
      ) : (
        <ol className="side-log-list">
          {visible.map((step) => {
            const kind = resultKind(step);
            const current = step.step === cursor;
            return (
              <motion.li
                key={step.step}
                className={current ? "side-log-item side-log-current" : "side-log-item"}
                initial={reduce || !current ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <p className="side-log-meta">
                  <span className="font-mono">Step {step.step}</span>
                  <span className="font-mono">Page {step.page}</span>
                  <span className={tagClass(kind)}>{resultLabel(kind)}</span>
                </p>
                <p>{step.explanation}</p>
              </motion.li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
