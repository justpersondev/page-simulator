/**
 * Sentences for a replacement the lab already shows on the step explanation.
 * The algorithm classes choose a frame. This file says why, in the same words.
 */

import { FifoReplacement } from "./algorithms/fifo/fifo.ts";
import { LruReplacement } from "./algorithms/lru/lru.ts";
import { OptimalReplacement } from "./algorithms/optimal/optimal.ts";
import type { FrameTable, ReplacementPolicy } from "./types.ts";

export function evictionReason(
  policy: ReplacementPolicy,
  frames: FrameTable,
  victim: number,
  upcoming: readonly number[],
): string {
  const evicted = frames[victim];
  if (evicted === undefined || evicted === null) {
    throw new Error(`${policyName(policy)} selected an empty frame.`);
  }

  if (policy instanceof FifoReplacement) return fifoReason(evicted, frames);
  if (policy instanceof LruReplacement) return lruReason(evicted, frames, policy.last, victim);
  if (policy instanceof OptimalReplacement) {
    return optimalReason(
      evicted,
      victim,
      frames.map((page) => nextUseDistance(page, upcoming)),
    );
  }
  throw new Error("Unknown replacement policy.");
}

function policyName(policy: ReplacementPolicy): string {
  if (policy instanceof FifoReplacement) return "FIFO";
  if (policy instanceof LruReplacement) return "LRU";
  if (policy instanceof OptimalReplacement) return "OPTIMAL";
  return "Replacement";
}

function nextUseDistance(page: number | null, upcoming: readonly number[]): number | null {
  if (page === null) return null;
  const next = upcoming.indexOf(page);
  return next === -1 ? Number.POSITIVE_INFINITY : next;
}

function fifoReason(evicted: number, frames: FrameTable): string {
  if (countResident(frames) === 1) {
    return `FIFO evicts page ${evicted} because it is the only resident page.`;
  }

  return `FIFO evicts page ${evicted} because it entered memory before the other resident pages.`;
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

function countResident(frames: FrameTable): number {
  let count = 0;
  for (const page of frames) {
    if (page !== null) count += 1;
  }
  return count;
}

function isDistance(value: number | null): value is number {
  return value !== null;
}
