/**
 * Hit and fault ratios for a whole run, or for the steps up to a playback cursor.
 *
 * Hit ratio  = (hits / requests) * 100
 * Fault ratio = (faults / requests) * 100
 *
 * The initial empty snapshot is not a request. Ratios are 0 before the first request
 * so the UI never has to display NaN. Values are not rounded.
 */

import type { SimulationMetrics, SimulationStep } from "./types.ts";

export function computeMetrics(steps: readonly SimulationStep[]): SimulationMetrics {
  let hits = 0;
  let faults = 0;

  for (const step of steps) {
    if (step.result === "hit") hits += 1;
    else if (step.result === "fault") faults += 1;
  }

  return ratios(hits, faults);
}

/** `cursor` 0 is empty memory. `cursor` 1 includes the first request only. */
export function metricsUpTo(
  steps: readonly SimulationStep[],
  cursor: number,
): SimulationMetrics {
  if (!Number.isInteger(cursor) || cursor < 0 || steps.length === 0) {
    return ratios(0, 0);
  }

  const lastIncluded = Math.min(cursor, steps.length - 1);
  return computeMetrics(steps.slice(0, lastIncluded + 1));
}

export function formatPercent(ratio: number): string {
  return `${ratio.toFixed(2)}%`;
}

function ratios(hits: number, faults: number): SimulationMetrics {
  const requests = hits + faults;
  if (requests === 0) {
    return { requests: 0, hits: 0, faults: 0, hitRatio: 0, faultRatio: 0 };
  }

  // Multiply first so an even percentage, such as 15 faults out of 20
  // requests, is the integer 75 rather than a nearby binary fraction.
  return {
    requests,
    hits,
    faults,
    hitRatio: (hits * 100) / requests,
    faultRatio: (faults * 100) / requests,
  };
}
