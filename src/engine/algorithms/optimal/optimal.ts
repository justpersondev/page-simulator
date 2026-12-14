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

import type { FrameTable, ReplacementPolicy, VictimChoice } from "../../types.ts";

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

  selectVictim(frames: FrameTable, upcoming: readonly number[]): VictimChoice {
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

    const evicted = frames[victim];
    if (evicted === undefined || evicted === null) {
      throw new Error("OPTIMAL selected an empty frame.");
    }

    return {
      frameIndex: victim,
      reason: optimalReason(evicted, victim, distances),
    };
  }
}

/** The simulator and the tests construct Optimal through this function. */
export function createOptimalPolicy(frameCount: number): ReplacementPolicy {
  return new OptimalReplacement(frameCount);
}

/** Null means an empty frame. Infinity means the page is never referenced again. */
function nextUseDistance(page: number | null, upcoming: readonly number[]): number | null {
  if (page === null) return null;
  const next = upcoming.indexOf(page);
  return next === -1 ? Number.POSITIVE_INFINITY : next;
}

function optimalReason(
  evicted: number,
  victim: number,
  distances: readonly (number | null)[],
): string {
  const distance = distances[victim];
  if (distance === null || distance === undefined) {
    throw new Error("OPTIMAL selected an empty frame.");
  }

  const resident = distances.filter(isDistance);
  if (resident.length === 1) {
    return `OPTIMAL evicts page ${evicted} because it is the only resident page.`;
  }

  if (!Number.isFinite(distance)) {
    const unused = resident.filter((value) => !Number.isFinite(value)).length;
    if (unused > 1) {
      return `OPTIMAL evicts page ${evicted} because it is never referenced again, and it was loaded earlier than the other unused resident pages.`;
    }
    return `OPTIMAL evicts page ${evicted} because it is never referenced again.`;
  }

  const ahead = distance + 1;
  const unit = ahead === 1 ? "request" : "requests";
  const tied = resident.filter((value) => value === distance).length > 1;
  if (tied) {
    return `OPTIMAL evicts page ${evicted} because its next reference is ${ahead} ${unit} later, tied with another resident page, so the earlier loaded page is evicted.`;
  }

  return `OPTIMAL evicts page ${evicted} because its next reference is ${ahead} ${unit} later, farther than every other resident page.`;
}

function isDistance(value: number | null): value is number {
  return value !== null;
}
