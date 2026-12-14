import { useLayoutEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import type { SimulationStep } from "../engine/types.ts";
import { RamRack } from "./RamRack.tsx";

export function ArrivalBoard({ step }: { step: SimulationStep }) {
  const reduce = useReducedMotion();
  const boardRef = useRef<HTMLDivElement>(null);
  const originRef = useRef<HTMLDivElement>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const flyX = useMotionValue(0);
  const flyY = useMotionValue(0);
  const flyOpacity = useMotionValue(0);

  useLayoutEffect(() => {
    const board = boardRef.current;
    const origin = originRef.current;
    const target = step.frameIndex === null ? null : frameRefs.current[step.frameIndex];
    if (reduce || step.page === null || !board || !origin || !target) {
      flyOpacity.set(0);
      return;
    }
    const boardBox = board.getBoundingClientRect();
    const originBox = origin.getBoundingClientRect();
    const targetBox = target.getBoundingClientRect();
    const chip = 52;
    flyX.set(originBox.left + originBox.width / 2 - chip / 2 - boardBox.left);
    flyY.set(originBox.top + originBox.height / 2 - chip / 2 - boardBox.top);
    flyOpacity.set(1);
    const endX = targetBox.left + targetBox.width / 2 - chip / 2 - boardBox.left;
    const endY = targetBox.top + targetBox.height / 2 - chip / 2 - boardBox.top;
    const xAnim = animate(flyX, endX, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
    const yAnim = animate(flyY, endY, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
    const fade = window.setTimeout(() => {
      animate(flyOpacity, 0, { duration: 0.16 });
    }, 460);
    return () => {
      xAnim.stop();
      yAnim.stop();
      window.clearTimeout(fade);
    };
  }, [step.step, step.page, step.frameIndex, reduce, flyOpacity, flyX, flyY]);

  return (
    <div ref={boardRef} className="memory-show">
      <div className="arrival-bay">
        <p className="kicker">Request</p>
        <div ref={originRef} className="page-token">
          {step.page === null ? "–" : step.page}
        </div>
        <p className="text-[12px] text-muted">
          {step.page === null ? "Waiting" : "Into a frame"}
        </p>
      </div>
      <RamRack step={step} frameRefs={frameRefs} />
      {step.page !== null && (
        <motion.div className="flying-page" style={{ x: flyX, y: flyY, opacity: flyOpacity }} aria-hidden="true">
          {step.page}
        </motion.div>
      )}
    </div>
  );
}
