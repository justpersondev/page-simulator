/**
 * First In, First Out.
 *
 * The queue stores frame indexes in the order their current pages were loaded.
 * The front of the queue is the oldest page. A hit does not move that page.
 */

import type { FrameTable, ReplacementPolicy, VictimChoice } from "../../types.ts";

export class FifoReplacement implements ReplacementPolicy {
  readonly name = "FIFO" as const;
  private readonly arrivalOrder: number[] = [];

  onHit(): void {
    // A later reference does not make a page "newer" under FIFO.
  }

  onLoad(frameIndex: number): void {
    // Replacement reuses a frame, so drop its previous arrival, then record the new one.
    const previous = this.arrivalOrder.indexOf(frameIndex);
    if (previous !== -1) {
      this.arrivalOrder.splice(previous, 1);
    }
    this.arrivalOrder.push(frameIndex);
  }

  selectVictim(frames: FrameTable): VictimChoice {
    const frameIndex = this.arrivalOrder[0];
    if (frameIndex === undefined) {
      throw new Error("FIFO has no resident page to replace.");
    }

    const evicted = frames[frameIndex];
    if (evicted === undefined || evicted === null) {
      throw new Error("FIFO queue points at an empty frame.");
    }

    return {
      frameIndex,
      reason: fifoReason(evicted, frames),
    };
  }
}

/** The simulator and the tests construct FIFO through this function. */
export function createFifoPolicy(): ReplacementPolicy {
  return new FifoReplacement();
}

function fifoReason(evicted: number, frames: FrameTable): string {
  if (countResident(frames) === 1) {
    return `FIFO evicts page ${evicted} because it is the only resident page.`;
  }

  return `FIFO evicts page ${evicted} because it entered memory before the other resident pages.`;
}

function countResident(frames: FrameTable): number {
  let count = 0;
  for (const page of frames) {
    if (page !== null) count += 1;
  }
  return count;
}
