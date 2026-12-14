import { describe, expect, it } from "vitest";
import { computeMetrics, formatPercent, metricsUpTo } from "../../src/engine/metrics.ts";
import type { SimulationStep } from "../../src/engine/types.ts";

const steps: readonly SimulationStep[] = [
  {
    step: 0,
    page: null,
    result: "initial",
    replaced: false,
    frames: [null],
    frameIndex: null,
    evictedPage: null,
    explanation: "Memory is empty. No page has been requested yet.",
  },
  {
    step: 1,
    page: 1,
    result: "fault",
    replaced: false,
    frames: [1],
    frameIndex: 0,
    evictedPage: null,
    explanation: "Loaded page 1.",
  },
  {
    step: 2,
    page: 1,
    result: "hit",
    replaced: false,
    frames: [1],
    frameIndex: 0,
    evictedPage: null,
    explanation: "Page 1 is a hit.",
  },
];

describe("metrics", () => {
  it("uses hit ratio = hits / requests and fault ratio = faults / requests", () => {
    expect(computeMetrics(steps)).toEqual({
      requests: 2,
      hits: 1,
      faults: 1,
      hitRatio: 50,
      faultRatio: 50,
    });
  });

  it("ignores the initial snapshot and counts only requests up to the cursor", () => {
    expect(metricsUpTo(steps, 0)).toEqual({
      requests: 0,
      hits: 0,
      faults: 0,
      hitRatio: 0,
      faultRatio: 0,
    });
    expect(metricsUpTo(steps, 1)).toEqual({
      requests: 1,
      hits: 0,
      faults: 1,
      hitRatio: 0,
      faultRatio: 100,
    });
    expect(metricsUpTo(steps, 2)).toEqual(computeMetrics(steps));
  });

  it("returns zero ratios for an empty history instead of NaN", () => {
    expect(computeMetrics([]).hitRatio).toBe(0);
    expect(computeMetrics([]).faultRatio).toBe(0);
    expect(formatPercent(25)).toBe("25.00%");
  });
});
