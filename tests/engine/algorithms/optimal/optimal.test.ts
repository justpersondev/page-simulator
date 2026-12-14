import { describe, expect, it } from "vitest";
import { evictionReason } from "../../../../src/engine/explanations.ts";
import { createOptimalPolicy } from "../../../../src/engine/policies.ts";
import { COMPARISON_PAGES } from "../../../../src/engine/sequences.ts";
import { runSimulation } from "../../../../src/engine/simulator.ts";

describe("OPTIMAL", () => {
  it("reports 9 faults for the textbook comparison string with 3 frames", () => {
    const result = runSimulation(COMPARISON_PAGES, 3, "OPTIMAL");

    expect(result.metrics.faults).toBe(9);
    expect(result.metrics.hits).toBe(11);
    expect(result.metrics.requests).toBe(20);
    expect(result.metrics.hitRatio).toBe(55);
    expect(result.metrics.faultRatio).toBe(45);
  });

  it("evicts the resident page whose next reference is farthest", () => {
    const policy = createOptimalPolicy(3);
    policy.onLoad(0, 1);
    policy.onLoad(1, 2);
    policy.onLoad(2, 3);

    const frameIndex = policy.selectVictim([1, 2, 3], [3, 2, 1]);
    expect(frameIndex).toBe(0);
    expect(evictionReason(policy, [1, 2, 3], frameIndex, [3, 2, 1])).toContain(
      "3 requests later",
    );

    const result = runSimulation([1, 2, 3, 4, 3, 2, 1], 3, "OPTIMAL");
    expect(result.steps[4].evictedPage).toBe(1);
    expect(result.steps[4].frames).toEqual([4, 2, 3]);
    expect(result.steps[4].explanation).toContain(
      "OPTIMAL evicts page 1 because its next reference is 3 requests later, farther than every other resident page.",
    );
  });

  it("evicts a page that is never referenced again", () => {
    const result = runSimulation([1, 2, 3, 1], 2, "OPTIMAL");

    expect(result.steps[3].evictedPage).toBe(2);
    expect(result.steps[3].frames).toEqual([1, 3]);
    expect(result.steps[3].explanation).toContain("never referenced again");
    expect(result.steps[3].explanation).not.toContain("loaded earlier");
  });

  it("breaks a never-used-again tie by evicting the page loaded earliest", () => {
    const policy = createOptimalPolicy(2);
    policy.onLoad(0, 1);
    policy.onLoad(1, 2);

    const frameIndex = policy.selectVictim([1, 2], []);
    expect(frameIndex).toBe(0);
    expect(evictionReason(policy, [1, 2], frameIndex, [])).toContain("loaded earlier");

    const result = runSimulation([1, 2, 3], 2, "OPTIMAL");
    expect(result.steps[3].evictedPage).toBe(1);
    expect(result.steps[3].frames).toEqual([3, 2]);
    expect(result.steps[3].explanation).toContain(
      "it was loaded earlier than the other unused resident pages",
    );
  });
});
