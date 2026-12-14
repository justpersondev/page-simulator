/**
 * First In, First Out.
 *
 * The queue stores frame indexes in the order their current pages were loaded.
 * The front of the queue is the oldest page. A hit does not move that page.
 */

import type { FrameTable, ReplacementPolicy } from "./types.ts";

export function createFifoPolicy(): ReplacementPolicy {
  const arrivalOrder: number[] = [];

  return {
    name: "FIFO",

    onHit() {
      // A later reference does not make a page "newer" under FIFO.
    },

    onLoad(frameIndex) {
      // Replacement reuses a frame, so drop its previous arrival, then record the new one.
      const previous = arrivalOrder.indexOf(frameIndex);
      if (previous !== -1) {
        arrivalOrder.splice(previous, 1);
      }
      arrivalOrder.push(frameIndex);
    },

    selectVictim(frames) {
      const frameIndex = arrivalOrder[0];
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
    },
  };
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
