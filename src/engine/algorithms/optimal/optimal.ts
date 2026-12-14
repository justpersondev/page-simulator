/**
 * Optimal (Belady's algorithm).
 *
 * Replace the resident page whose next reference is farthest in the future.
 * A page that never appears again has an infinite distance, so it is chosen
 * ahead of any page that will be used.
 *
 * Tie-break: if several pages are equally far away, including several pages
 * that are never used again, evict the one that was loaded earliest.
 * A normal reference string cannot tie on a finite distance, because each
 * future request names one page and each page occupies one frame. The
 * equal-distance branch still covers the "never used again" tie.
 *
 * Optimal needs the future reference string, so it is a benchmark, not a
 * policy an operating system can run online.
 */

import type { FrameTable, ReplacementPolicy } from "../../types.ts";

export class OptimalReplacement implements ReplacementPolicy {
  readonly name = "OPTIMAL" as const;
  private readonly loadedAt: number[];

  constructor(frameCount: number) {
    this.loadedAt = Array.from({ length: frameCount }, () => -1);
  }

  onHit(): void {
    // Past references do not change which future use is farthest.
  }

  onLoad(frameIndex: number, step: number): void {
    this.loadedAt[frameIndex] = step;
  }

  selectVictim(frames: FrameTable, upcoming: readonly number[]): number {
    const distances = frames.map((page) => nextUseDistance(page, upcoming));
    let victim = distances.findIndex((distance) => distance !== null);
    if (victim === -1) {
      throw new Error("OPTIMAL found no resident page to replace.");
    }

    for (let index = victim + 1; index < distances.length; index += 1) {
      const distance = distances[index];
      const bestDistance = distances[victim];
      if (distance === null || bestDistance === null) continue;

      const farther = distance > bestDistance;
      // Equal distance keeps the earlier load. The scan walks upward, so an
      // equal load time also keeps the lower frame number.
      const tiedButLoadedEarlier =
        distance === bestDistance && this.loadedAt[index] < this.loadedAt[victim];

      if (farther || tiedButLoadedEarlier) {
        victim = index;
      }
    }

    if (frames[victim] == null) {
      throw new Error("OPTIMAL selected an empty frame.");
    }

    return victim;
  }
}

/** The simulator and the tests construct Optimal through this function. */
export function createOptimalPolicy(frameCount: number): ReplacementPolicy {
  return new OptimalReplacement(frameCount);
}

/** Null means an empty frame. Infinity means the page is never referenced again. */
export function nextUseDistance(page: number | null, upcoming: readonly number[]): number | null {
  if (page === null) return null;
  const next = upcoming.indexOf(page);
  return next === -1 ? Number.POSITIVE_INFINITY : next;
}
