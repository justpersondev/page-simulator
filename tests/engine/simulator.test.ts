import { describe, expect, it } from "vitest";
import { metricsUpTo } from "../../src/engine/metrics.ts";
import { COMPARISON_PAGES } from "../../src/engine/sequences.ts";
import {
  formatTrace,
  normalizeAlgorithm,
  resetCursor,
  runSimulation,
  stepBack,
  stepForward,
} from "../../src/engine/simulator.ts";
import { displayFrame } from "../../src/engine/types.ts";
import type { AlgorithmName, SimulationResult } from "../../src/engine/types.ts";
import { SimulationInputError } from "../../src/engine/validate.ts";

const ALGORITHMS: readonly AlgorithmName[] = ["FIFO", "LRU", "OPTIMAL"];

describe("simulation history", () => {
  it("fills empty frames before replacing a resident page", () => {
    const result = runSimulation([8, 1, 5, 1], 3, "FIFO");

    expect(result.steps[0].frames).toEqual([null, null, null]);
    expect(result.steps[0].result).toBe("initial");
    expect(result.steps.slice(1, 4).map((step) => step.evictedPage)).toEqual([
      null,
      null,
      null,
    ]);
    expect(result.steps[2].explanation).toBe(
      "Page 1 is not in memory. Loaded it into empty frame 2.",
    );
    expect(result.steps[4].result).toBe("hit");
    expect(result.steps[4].explanation).toBe(
      "Page 1 is already in frame 2, so this request is a hit.",
    );
    expect(result.metrics).toMatchObject({ hits: 1, faults: 3, requests: 4 });
  });

  it("counts repeated references to a resident page as hits", () => {
    const result = runSimulation([5, 5, 5], 3, "LRU");

    expect(result.steps.map((step) => step.result)).toEqual([
      "initial",
      "fault",
      "hit",
      "hit",
    ]);
    expect(result.metrics).toMatchObject({ hits: 2, faults: 1 });
  });

  it("accepts page 0 and replaces the only page in a single frame", () => {
    const withZero = runSimulation([0, 0], 1, "FIFO");
    expect(withZero.steps[1].result).toBe("fault");
    expect(withZero.steps[2].result).toBe("hit");
    expect(withZero.steps[1].frames).toEqual([0]);

    for (const algorithm of ALGORITHMS) {
      const result = runSimulation([1, 2, 1], 1, algorithm);
      expect(result.metrics.faults).toBe(3);
      expect(result.steps[2].evictedPage).toBe(1);
      expect(result.steps[2].replaced).toBe(true);
      expect(result.steps[3].evictedPage).toBe(2);
      expect(result.steps[3].frames).toEqual([1]);
      expect(result.steps[2].explanation).toContain("only resident page");
    }
  });

  it("keeps an immutable snapshot for every request", () => {
    for (const algorithm of ALGORITHMS) {
      const input = [...COMPARISON_PAGES];
      const result = runSimulation(input, 3, algorithm.toLowerCase());
      input[0] = 99;

      expect(result.algorithm).toBe(algorithm);
      expect(result.pages).toEqual([...COMPARISON_PAGES]);
      expectFaithfulTrace(result);
      expect(Object.isFrozen(result.steps[1].frames)).toBe(true);
      const snapshot = result.steps[1].frames as (number | null)[];
      expect(() => {
        snapshot[0] = 9;
      }).toThrow(TypeError);
      expect(result.steps[1].frames).not.toBe(result.steps[2].frames);
    }
  });

  it("restores frames, results, evictions, and statistics when playback moves back", () => {
    const result = runSimulation(COMPARISON_PAGES, 3, "lru");
    const seen: Array<{
      frames: readonly (number | null)[];
      result: string;
      evicted: number | null;
      page: number | null;
      metrics: ReturnType<typeof metricsUpTo>;
    }> = [];

    let cursor = resetCursor();
    while (true) {
      const step = result.steps[cursor];
      seen.push({
        frames: [...step.frames],
        result: step.result,
        evicted: step.evictedPage,
        page: step.page,
        metrics: metricsUpTo(result.steps, cursor),
      });
      if (cursor === result.steps.length - 1) break;
      const next = stepForward(result.steps.length, cursor);
      expect(next).toBe(cursor + 1);
      cursor = next;
    }

    expect(stepForward(result.steps.length, cursor)).toBe(cursor);
    expect(seen[cursor].metrics).toEqual(result.metrics);
    expect(seen[3].metrics.requests).toBeLessThan(result.metrics.requests);

    while (cursor > 0) {
      cursor = stepBack(result.steps.length, cursor);
      const step = result.steps[cursor];
      expect([...step.frames]).toEqual(seen[cursor].frames);
      expect(step.result).toBe(seen[cursor].result);
      expect(step.evictedPage).toBe(seen[cursor].evicted);
      expect(step.page).toBe(seen[cursor].page);
      expect(metricsUpTo(result.steps, cursor)).toEqual(seen[cursor].metrics);
    }

    expect(cursor).toBe(resetCursor());
    expect(metricsUpTo(result.steps, cursor)).toEqual({
      requests: 0,
      hits: 0,
      faults: 0,
      hitRatio: 0,
      faultRatio: 0,
    });
    expect(result.steps[0].frames).toEqual([null, null, null]);
  });

  it("prints the fault count in the study trace", () => {
    const trace = formatTrace(runSimulation(COMPARISON_PAGES, 3, "FIFO"));
    expect(trace).toContain("faults 15");
    expect(trace).toContain("FIFO   frames 3");
  });

  it("numbers displayed frames from 1", () => {
    expect(displayFrame(0)).toBe(1);
    expect(displayFrame(9)).toBe(10);
  });
});

describe("simulation input", () => {
  it("rejects a page list longer than 100", () => {
    const pages = Array.from({ length: 101 }, () => 1);
    expect(() => runSimulation(pages, 3, "FIFO")).toThrow(
      "A script can list at most 100 pages.",
    );
  });

  it("rejects an empty page sequence", () => {
    expect(() => runSimulation([], 3, "FIFO")).toThrow(SimulationInputError);
    expect(() => runSimulation([], 3, "FIFO")).toThrow(
      "Page sequence cannot be empty.",
    );
  });

  it("rejects frame counts outside 1 to 10", () => {
    for (const frameCount of [0, 11, -3, 1.2, Number.NaN]) {
      expect(() => runSimulation([1], frameCount, "FIFO")).toThrow(
        "Frame count must be between 1 and 10.",
      );
    }

    expect(runSimulation([1], 1, "FIFO").frameCount).toBe(1);
    expect(runSimulation([1], 10, "OPTIMAL").frameCount).toBe(10);
  });

  it("rejects negative and non-integer page numbers", () => {
    for (const page of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => runSimulation([page], 1, "FIFO")).toThrow(
        "Page values must be non-negative integers.",
      );
    }
  });

  it("accepts algorithm names in any case and rejects unknown names", () => {
    expect(normalizeAlgorithm(" fifo ")).toBe("FIFO");
    expect(normalizeAlgorithm("optimal")).toBe("OPTIMAL");
    expect(() => runSimulation([1], 1, "CLOCK")).toThrow(
      'Unknown algorithm "CLOCK". Use FIFO, LRU, OPTIMAL.',
    );
  });
});

function expectFaithfulTrace(result: SimulationResult): void {
  expect(result.steps).toHaveLength(result.pages.length + 1);
  expect(result.metrics.hits + result.metrics.faults).toBe(result.pages.length);
  expect(result.metrics.hitRatio + result.metrics.faultRatio).toBeCloseTo(100, 8);
  expect(result.metrics).toEqual(metricsUpTo(result.steps, result.steps.length - 1));

  for (let index = 1; index < result.steps.length; index += 1) {
    const step = result.steps[index];
    const previous = result.steps[index - 1];
    if (step.frameIndex === null || step.page === null) {
      throw new Error(`Step ${index} is missing its page or frame.`);
    }

    expect(step.step).toBe(index);
    expect(step.page).toBe(result.pages[index - 1]);
    expect(step.frames).toHaveLength(result.frameCount);
    expect(step.frames[step.frameIndex]).toBe(step.page);
    expect(step.replaced).toBe(step.evictedPage !== null);
    expect(new Set(step.frames.filter((page) => page !== null)).size).toBe(
      step.frames.filter((page) => page !== null).length,
    );

    if (step.result === "hit") {
      expect(previous.frames).toContain(step.page);
      expect(step.evictedPage).toBeNull();
      expect(step.frames).toEqual(previous.frames);
    } else {
      expect(step.result).toBe("fault");
      expect(previous.frames).not.toContain(step.page);
      const memoryWasFull = previous.frames.every((frame) => frame !== null);
      expect(step.replaced).toBe(memoryWasFull);
      if (step.evictedPage !== null) {
        expect(previous.frames[step.frameIndex]).toBe(step.evictedPage);
        expect(step.frames).not.toContain(step.evictedPage);
      }
    }
  }
}
