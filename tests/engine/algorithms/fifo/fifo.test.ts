import { describe, expect, it } from "vitest";
import { createFifoPolicy } from "../../../../src/engine/policies.ts";
import { BELADY_PAGES, COMPARISON_PAGES } from "../../../../src/engine/sequences.ts";
import { runSimulation } from "../../../../src/engine/simulator.ts";

describe("FIFO", () => {
  it("reports 15 faults for the textbook comparison string with 3 frames", () => {
    const result = runSimulation(COMPARISON_PAGES, 3, "FIFO");

    expect(result.metrics.faults).toBe(15);
    expect(result.metrics.hits).toBe(5);
    expect(result.metrics.requests).toBe(20);
    expect(result.metrics.hitRatio).toBe(25);
    expect(result.metrics.faultRatio).toBe(75);
  });

  it("shows Belady's anomaly: 4 frames fault more often than 3", () => {
    const three = runSimulation(BELADY_PAGES, 3, "FIFO");
    const four = runSimulation(BELADY_PAGES, 4, "FIFO");

    expect(three.metrics.faults).toBe(9);
    expect(four.metrics.faults).toBe(10);
    expect(four.metrics.faults).toBeGreaterThan(three.metrics.faults);
    expect(three.pages).toEqual(four.pages);
  });

  it("does not refresh arrival order when a resident page is referenced again", () => {
    const policy = createFifoPolicy();
    policy.onLoad(0, 1);
    policy.onLoad(1, 2);
    policy.onLoad(2, 3);
    policy.onHit(0, 4);

    expect(policy.selectVictim([1, 2, 3], [])).toBe(0);

    const result = runSimulation([1, 2, 3, 1, 4], 3, "FIFO");
    expect(result.steps[4].result).toBe("hit");
    expect(result.steps[5].evictedPage).toBe(1);
    expect(result.steps[5].frames).toEqual([4, 2, 3]);
    expect(result.steps[5].explanation).toContain(
      "FIFO evicts page 1 because it entered memory before the other resident pages.",
    );
  });

  it("moves a replaced frame to the back of the arrival queue", () => {
    const policy = createFifoPolicy();
    policy.onLoad(0, 1);
    policy.onLoad(1, 2);
    policy.onLoad(2, 3);
    policy.onLoad(0, 4);

    expect(policy.selectVictim([4, 2, 3], [])).toBe(1);
  });
});
