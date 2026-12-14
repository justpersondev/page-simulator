import { useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import type { AlgorithmName, SimulationStep } from "../../engine/types.ts";
import { resultKind } from "../../lab/format.ts";
import { playOutcome, playTravel } from "../../lab/sound.ts";
import { RamRack } from "../shared/RamRack.tsx";

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function segment(value: number, start: number, end: number): number {
  return clamp01((value - start) / (end - start));
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function quad(
  t: number,
  from: { x: number; y: number },
  control: { x: number; y: number },
  to: { x: number; y: number },
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
    y: u * u * from.y + 2 * u * t * control.y + t * t * to.y,
  };
}

function centerWithin(node: HTMLElement, board: HTMLElement): { x: number; y: number } {
  const nodeBox = node.getBoundingClientRect();
  const boardBox = board.getBoundingClientRect();
  return {
    x: nodeBox.left + nodeBox.width / 2 - boardBox.left,
    y: nodeBox.top + nodeBox.height / 2 - boardBox.top,
  };
}

export function ArrivalBoard({
  step,
  previous,
  speedMs,
  algorithm,
  onTraveling,
}: {
  step: SimulationStep;
  previous: SimulationStep;
  speedMs: number;
  algorithm: AlgorithmName;
  onTraveling?: (traveling: boolean) => void;
}) {
  const reduce = useReducedMotion();
  const boardRef = useRef<HTMLDivElement>(null);
  const originRef = useRef<HTMLDivElement>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const heard = useRef(step.step);
  const [cursorSeen, setCursorSeen] = useState(step.step);
  const [flying, setFlying] = useState(false);

  if (step.step !== cursorSeen) {
    setCursorSeen(step.step);
    setFlying(step.step === cursorSeen + 1 && step.page !== null && !reduce);
  }

  const display = flying ? previous : step;
  const flyX = useMotionValue(0);
  const flyY = useMotionValue(0);
  const flyOpacity = useMotionValue(0);
  const flyScale = useMotionValue(1);
  const leaveX = useMotionValue(0);
  const leaveY = useMotionValue(0);
  const leaveOpacity = useMotionValue(0);
  const originX = useMotionValue(0);
  const originY = useMotionValue(0);
  const lineX = useTransform(flyX, (value) => value + 26);
  const lineY = useTransform(flyY, (value) => value + 26);

  useLayoutEffect(() => {
    const from = heard.current;
    heard.current = step.step;
    const forward = step.step === from + 1 && step.result !== "initial";
    if (!flying) {
      flyOpacity.set(0);
      leaveOpacity.set(0);
      onTraveling?.(false);
      if (forward) playOutcome(resultKind(step));
      return;
    }
    onTraveling?.(true);

    const board = boardRef.current;
    const origin = originRef.current;
    const target = step.frameIndex === null ? null : frameRefs.current[step.frameIndex];
    if (!board || !origin || !target) {
      onTraveling?.(false);
      setFlying(false);
      playOutcome(resultKind(step));
      return;
    }

    const start = centerWithin(origin, board);
    const end = centerWithin(target, board);
    const control = {
      x: (start.x + end.x) / 2,
      y: Math.min(start.y, end.y) - 42,
    };
    const leaveEnd = { x: end.x + 78, y: end.y - 56 };
    const leaveControl = { x: end.x + 24, y: end.y - 72 };
    originX.set(start.x);
    originY.set(start.y);
    const duration = Math.min(1.02, Math.max(0.28, (speedMs / 1000) * 0.85));
    let cued = false;
    playTravel();
    const controls = animate(0, 1, {
      duration,
      ease: "linear",
      onUpdate(value) {
        const travel = smooth(segment(value, 0.08, 0.7));
        const point = quad(travel, start, control, end);
        flyX.set(point.x - 26);
        flyY.set(point.y - 26);
        flyOpacity.set(Math.min(segment(value, 0.02, 0.12), 1 - segment(value, 0.72, 0.86)));
        flyScale.set(1 - 0.16 * segment(value, 0.68, 0.86));
        if (step.replaced && step.evictedPage !== null) {
          const leaving = smooth(segment(value, 0.1, 0.66));
          const out = quad(leaving, end, leaveControl, leaveEnd);
          leaveX.set(out.x - 26);
          leaveY.set(out.y - 26);
          leaveOpacity.set(Math.min(segment(value, 0.08, 0.16), 1 - segment(value, 0.52, 0.7)));
        }
        if (value >= 0.8 && !cued) {
          cued = true;
          flyOpacity.set(0);
          leaveOpacity.set(0);
          playOutcome(resultKind(step));
          onTraveling?.(false);
          setFlying(false);
        }
      },
    });
    return () => controls.stop();
  }, [
    flying,
    step,
    speedMs,
    flyOpacity,
    flyScale,
    flyX,
    flyY,
    leaveOpacity,
    leaveX,
    leaveY,
    originX,
    originY,
    onTraveling,
  ]);

  return (
    <div ref={boardRef} className="memory-show">
      <div className="arrival-bay">
        <p className="kicker">{algorithm}</p>
        <p className="text-[12px] text-muted">Process</p>
        <motion.div
          key={step.step}
          ref={originRef}
          className="page-token"
          initial={reduce ? false : { scale: 0.9, opacity: 0.35 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.16 }}
        >
          {step.page === null ? "–" : step.page}
        </motion.div>
        <p className="text-[12px] text-muted">
          {step.page === null ? "Idle" : flying ? "Sending" : "This request"}
        </p>
      </div>
      <div className="ram-stage">
        <p className="ram-stage-label">Physical RAM</p>
        <RamRack
        step={display}
        frameRefs={frameRefs}
        hold={flying}
        ghost={false}
        blankIndex={flying && step.replaced ? step.frameIndex : null}
      />
      </div>
      <svg className="travel-bus" aria-hidden="true">
        <motion.line
          x1={originX}
          y1={originY}
          x2={lineX}
          y2={lineY}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="3 4"
          style={{ opacity: flyOpacity }}
        />
      </svg>
      {step.page !== null && (
        <motion.div
          className="flying-page"
          style={{ x: flyX, y: flyY, opacity: flyOpacity, scale: flyScale }}
          aria-hidden="true"
        >
          {step.page}
        </motion.div>
      )}
      {step.replaced && step.evictedPage !== null && (
        <motion.div
          className="leaving-page"
          style={{ x: leaveX, y: leaveY, opacity: leaveOpacity }}
          aria-hidden="true"
        >
          <strong>{step.evictedPage}</strong>
          <span className="chip-tag">Out</span>
        </motion.div>
      )}
    </div>
  );
}
