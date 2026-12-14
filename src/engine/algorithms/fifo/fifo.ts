/**
 * First In, First Out.
 *
 * The queue stores frame indexes in the order their current pages were loaded.
 * The front of the queue is the oldest page. A hit does not move that page.
 */

import type { FrameTable, ReplacementPolicy } from "../../types.ts";

export class FifoReplacement implements ReplacementPolicy {
  readonly name = "FIFO" as const;
  private readonly arrivalOrder: number[] = [];

  onHit(): void {
    // A later reference does not make a page newer under FIFO.
  }

  onLoad(frameIndex: number): void {
    // A replaced frame leaves its old place in line, then joins the back.
    const previous = this.arrivalOrder.indexOf(frameIndex);
    if (previous !== -1) {
      this.arrivalOrder.splice(previous, 1);
    }
    this.arrivalOrder.push(frameIndex);
  }

  selectVictim(frames: FrameTable): number {
    const frameIndex = this.arrivalOrder[0];
    if (frameIndex === undefined) {
      throw new Error("FIFO has no resident page to replace.");
    }

    if (frames[frameIndex] == null) {
      throw new Error("FIFO queue points at an empty frame.");
    }

    return frameIndex;
  }
}

/** The simulator and the tests construct FIFO through this function. */
export function createFifoPolicy(): ReplacementPolicy {
  return new FifoReplacement();
}
