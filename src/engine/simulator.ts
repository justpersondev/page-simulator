/**
 * Runs one reference string and keeps every memory snapshot.
 *
 * The loop is the same for every algorithm:
 *   1. If the page is already resident, record a hit.
 *   2. Otherwise fill the lowest-numbered empty frame.
 *   3. If memory is full, ask the policy which frame to replace.
 *
 * Playback does not run the algorithm again. A cursor into `steps`
 * is enough to move forward, move back, or reset. Cursor 0 is the
 * empty memory snapshot.
 */

import { createFifoPolicy } from "./algorithms/fifo/fifo.ts";
import { createLruPolicy } from "./algorithms/lru/lru.ts";
import { evictionReason } from "./explanations.ts";
import { formatPercent, computeMetrics } from "./metrics.ts";
import { createOptimalPolicy } from "./algorithms/optimal/optimal.ts";
import { displayFrame } from "./types.ts";
import type {
  AlgorithmName,
  FrameTable,
  ReplacementPolicy,
  SimulationResult,
  SimulationStep,
} from "./types.ts";
import { assertSimulationInput, SimulationInputError } from "./validate.ts";

const ALGORITHM_NAMES: readonly AlgorithmName[] = ["FIFO", "LRU", "OPTIMAL"];

export function normalizeAlgorithm(value: string): AlgorithmName {
  const normalized = value.trim().toUpperCase();
  if (normalized === "FIFO" || normalized === "LRU" || normalized === "OPTIMAL") {
    return normalized;
  }

  throw new SimulationInputError(
    `Unknown algorithm "${value.trim()}". Use ${ALGORITHM_NAMES.join(", ")}.`,
  );
}

export function runSimulation(
  pages: readonly number[],
  frameCount: number,
  algorithm: string,
): SimulationResult {
  assertSimulationInput(pages, frameCount);
  const name = normalizeAlgorithm(algorithm);
  const requests = [...pages];
  const frames: (number | null)[] = Array.from({ length: frameCount }, () => null);
  const policy = createPolicy(name, frameCount);
  const steps: SimulationStep[] = [initialStep(frameCount)];

  for (let index = 0; index < requests.length; index += 1) {
    const page = requests[index];
    const stepNumber = index + 1;
    const resident = frames.indexOf(page);

    if (resident !== -1) {
      policy.onHit(resident, stepNumber);
      steps.push(
        freezeStep({
          step: stepNumber,
          page,
          result: "hit",
          replaced: false,
          frames: [...frames],
          frameIndex: resident,
          evictedPage: null,
          explanation: `Page ${page} is already in frame ${displayFrame(resident)}, so this request is a hit.`,
        }),
      );
      continue;
    }

    const empty = frames.indexOf(null);
    if (empty !== -1) {
      frames[empty] = page;
      assertUniqueResident(frames);
      policy.onLoad(empty, stepNumber);
      steps.push(
        freezeStep({
          step: stepNumber,
          page,
          result: "fault",
          replaced: false,
          frames: [...frames],
          frameIndex: empty,
          evictedPage: null,
          explanation: `Page ${page} is not in memory. Loaded it into empty frame ${displayFrame(empty)}.`,
        }),
      );
      continue;
    }

    const upcoming = requests.slice(index + 1);
    const frameIndex = policy.selectVictim(frames, upcoming);
    const evicted = frames[frameIndex];
    if (evicted === undefined || evicted === null) {
      throw new Error("Replacement policy selected a frame that does not hold a page.");
    }

    const reason = evictionReason(policy, frames, frameIndex, upcoming);
    frames[frameIndex] = page;
    assertUniqueResident(frames);
    policy.onLoad(frameIndex, stepNumber);
    steps.push(
      freezeStep({
        step: stepNumber,
        page,
        result: "fault",
        replaced: true,
        frames: [...frames],
        frameIndex,
        evictedPage: evicted,
        explanation: `Page ${page} is not in memory. ${reason} Loaded page ${page} into frame ${displayFrame(frameIndex)}.`,
      }),
    );
  }

  return Object.freeze({
    algorithm: name,
    frameCount,
    pages: Object.freeze(requests),
    steps: Object.freeze(steps),
    metrics: Object.freeze(computeMetrics(steps)),
  });
}

export function resetCursor(): number {
  return 0;
}

export function stepForward(stepCount: number, cursor: number): number {
  const current = clampCursor(stepCount, cursor);
  if (stepCount <= 0) return 0;
  return Math.min(current + 1, stepCount - 1);
}

export function stepBack(stepCount: number, cursor: number): number {
  const current = clampCursor(stepCount, cursor);
  return Math.max(current - 1, 0);
}

export function formatTrace(result: SimulationResult): string {
  const rows = result.steps.map((step) => {
    const page = step.page === null ? " -" : String(step.page).padStart(2, " ");
    const memory = step.frames
      .map((frame) => (frame === null ? " -" : String(frame).padStart(2, " ")))
      .join(" ");
    const evicted = step.evictedPage === null ? "-" : String(step.evictedPage);
    return `${String(step.step).padStart(2, " ")}  ${page}  ${step.result.padEnd(7)}  ${memory}   evict ${evicted}`;
  });

  const { requests, hits, faults, hitRatio, faultRatio } = result.metrics;
  const summary = `requests ${requests}  hits ${hits}  faults ${faults}  hit ratio ${formatPercent(hitRatio)}  fault ratio ${formatPercent(faultRatio)}`;

  return [`${result.algorithm}   frames ${result.frameCount}`, ...rows, summary].join("\n");
}

function createPolicy(algorithm: AlgorithmName, frameCount: number): ReplacementPolicy {
  switch (algorithm) {
    case "FIFO":
      return createFifoPolicy();
    case "LRU":
      return createLruPolicy(frameCount);
    case "OPTIMAL":
      return createOptimalPolicy(frameCount);
    default: {
      const unknown: never = algorithm;
      throw new SimulationInputError(
        `Unknown algorithm "${String(unknown)}". Use FIFO, LRU, or OPTIMAL.`,
      );
    }
  }
}

function initialStep(frameCount: number): SimulationStep {
  return freezeStep({
    step: 0,
    page: null,
    result: "initial",
    replaced: false,
    frames: Array.from({ length: frameCount }, () => null),
    frameIndex: null,
    evictedPage: null,
    explanation: "Memory is empty. No page has been requested yet.",
  });
}

function freezeStep(step: SimulationStep): SimulationStep {
  return Object.freeze({
    ...step,
    frames: Object.freeze([...step.frames]),
  });
}

function clampCursor(stepCount: number, cursor: number): number {
  if (stepCount <= 0) return 0;
  if (!Number.isInteger(cursor) || cursor < 0) return 0;
  if (cursor >= stepCount) return stepCount - 1;
  return cursor;
}

function assertUniqueResident(frames: FrameTable): void {
  const seen = new Set<number>();
  for (const page of frames) {
    if (page === null) continue;
    if (seen.has(page)) {
      throw new Error(`Page ${page} is in more than one frame.`);
    }
    seen.add(page);
  }
}
