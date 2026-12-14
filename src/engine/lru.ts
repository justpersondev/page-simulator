/**
 * Least Recently Used.
 *
 * Each frame stores the step number of its latest reference.
 * A hit updates that time. The victim is the smallest time.
 * If two times are equal, the page loaded earlier is evicted.
 * The simulator gives every request its own step, so a normal run has no tie.
 */

import type { FrameTable, ReplacementPolicy } from "./types.ts";

export function createLruPolicy(frameCount: number): ReplacementPolicy {
  const lastUsed = Array.from({ length: frameCount }, () => -1);
  const loadedAt = Array.from({ length: frameCount }, () => -1);

  return {
    name: "LRU",

    onHit(frameIndex, step) {
      lastUsed[frameIndex] = step;
    },

    onLoad(frameIndex, step) {
      lastUsed[frameIndex] = step;
      loadedAt[frameIndex] = step;
    },

    selectVictim(frames) {
      let victim = -1;

      for (let index = 0; index < frames.length; index += 1) {
        if (frames[index] === null) continue;

        if (victim === -1) {
          victim = index;
          continue;
        }

        const usedEarlier = lastUsed[index] < lastUsed[victim];
        const sameUseButLoadedEarlier =
          lastUsed[index] === lastUsed[victim] && loadedAt[index] < loadedAt[victim];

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
        reason: lruReason(evicted, frames, lastUsed, victim),
      };
    },
  };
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
