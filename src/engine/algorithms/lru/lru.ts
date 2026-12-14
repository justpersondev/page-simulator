/**
 * Least Recently Used.
 *
 * Each frame stores the step number of its latest reference.
 * A hit updates that time. The victim is the smallest time.
 * If two times are equal, the page loaded earlier is evicted.
 * The simulator gives every request its own step, so a normal run has no tie.
 */

import type { FrameTable, ReplacementPolicy } from "../../types.ts";

export class LruReplacement implements ReplacementPolicy {
  readonly name = "LRU" as const;
  /** Step number of the latest reference in each frame. */
  readonly lastUsed: number[];
  private readonly loadedAt: number[];

  constructor(frameCount: number) {
    this.lastUsed = Array.from({ length: frameCount }, () => -1);
    this.loadedAt = Array.from({ length: frameCount }, () => -1);
  }

  onHit(frameIndex: number, step: number): void {
    this.lastUsed[frameIndex] = step;
  }

  onLoad(frameIndex: number, step: number): void {
    this.lastUsed[frameIndex] = step;
    this.loadedAt[frameIndex] = step;
  }

  selectVictim(frames: FrameTable): number {
    let victim = -1;

    for (let index = 0; index < frames.length; index += 1) {
      if (frames[index] === null) continue;

      if (victim === -1) {
        victim = index;
        continue;
      }

      const usedEarlier = this.lastUsed[index] < this.lastUsed[victim];
      const sameUseButLoadedEarlier =
        this.lastUsed[index] === this.lastUsed[victim] && this.loadedAt[index] < this.loadedAt[victim];

      if (usedEarlier || sameUseButLoadedEarlier) {
        victim = index;
      }
    }

    if (victim === -1) {
      throw new Error("LRU found no resident page to replace.");
    }

    if (frames[victim] == null) {
      throw new Error("LRU selected an empty frame.");
    }

    return victim;
  }
}

/** The simulator and the tests construct LRU through this function. */
export function createLruPolicy(frameCount: number): ReplacementPolicy {
  return new LruReplacement(frameCount);
}
