/**
 * Least Recently Used.
 *
 * Each frame stores the step number of its latest reference.
 * A hit updates that time. The victim is the smallest time.
 * If two times are equal, the page loaded earlier is evicted.
 * The simulator gives every request its own step, so a normal run has no tie.
 */

import type { FrameTable, ReplacementPolicy, VictimChoice } from "../../types.ts";

export class LruReplacement implements ReplacementPolicy {
  readonly name = "LRU" as const;
  private readonly lastUsed: number[];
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

  selectVictim(frames: FrameTable): VictimChoice {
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

    const evicted = frames[victim];
    if (evicted === undefined || evicted === null) {
      throw new Error("LRU selected an empty frame.");
    }

    return {
      frameIndex: victim,
      reason: lruReason(evicted, frames, this.lastUsed, victim),
    };
  }
}

/** The simulator and the tests construct LRU through this function. */
export function createLruPolicy(frameCount: number): ReplacementPolicy {
  return new LruReplacement(frameCount);
}

function lruReason(
  evicted: number,
  frames: FrameTable,
  lastUsed: readonly number[],
  victim: number,
): string {
  if (countResident(frames) === 1) {
    return `LRU evicts page ${evicted} because it is the only resident page.`;
  }

  const tied = frames.some((page, index) => {
    return page !== null && index !== victim && lastUsed[index] === lastUsed[victim];
  });

  if (tied) {
    return `LRU evicts page ${evicted} because it is tied for least recently used, and it was loaded earlier than the other pages in the tie.`;
  }

  return `LRU evicts page ${evicted} because it has gone unused longer than the other resident pages.`;
}

function countResident(frames: FrameTable): number {
  let count = 0;
  for (const page of frames) {
    if (page !== null) count += 1;
  }
  return count;
}
