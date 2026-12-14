import { describe, expect, it } from "vitest";
import { evictionReason } from "../../../../src/engine/explanations.ts";
import { createLruPolicy } from "../../../../src/engine/policies.ts";
import { COMPARISON_PAGES } from "../../../../src/engine/sequences.ts";
import { runSimulation } from "../../../../src/engine/simulator.ts";

describe("LRU", () => {
  it("reports 12 faults for the textbook comparison string with 3 frames", () => {
    const result = runSimulation(COMPARISON_PAGES, 3, "LRU");

    expect(result.metrics.faults).toBe(12);
    expect(result.metrics.hits).toBe(8);
    expect(result.metrics.requests).toBe(20);
    expect(result.metrics.hitRatio).toBe(40);
    expect(result.metrics.faultRatio).toBe(60);
  });

  it("updates the last-used time on a hit and protects that page", () => {
    const policy = createLruPolicy(3);
    policy.onLoad(0, 1);
    policy.onLoad(1, 2);
    policy.onLoad(2, 3);
    policy.onHit(0, 4);

    expect(policy.selectVictim([1, 2, 3], [])).toBe(1);

    const result = runSimulation([1, 2, 3, 1, 4], 3, "LRU");
    expect(result.steps[4].result).toBe("hit");
    expect(result.steps[5].evictedPage).toBe(2);
    expect(result.steps[5].frames).toEqual([1, 4, 3]);
    expect(result.steps[5].explanation).toContain(
      "LRU evicts page 2 because it has gone unused longer than the other resident pages.",
    );
  });

  it("breaks a last-used tie by keeping the page loaded later", () => {
    const policy = createLruPolicy(2);
    policy.onLoad(0, 5);
    policy.onLoad(1, 5);

    const frameIndex = policy.selectVictim([1, 2], []);
    expect(frameIndex).toBe(0);
    expect(evictionReason(policy, [1, 2], frameIndex, [])).toContain(
      "tied for least recently used",
    );
  });
});
