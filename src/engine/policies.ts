import { FifoReplacement } from "./algorithms/fifo/fifo.ts";
import { LruReplacement } from "./algorithms/lru/lru.ts";
import { OptimalReplacement } from "./algorithms/optimal/optimal.ts";
import type { ReplacementPolicy } from "./types.ts";

export function createFifoPolicy(): ReplacementPolicy {
  return new FifoReplacement();
}

export function createLruPolicy(n: number): ReplacementPolicy {
  return new LruReplacement(n);
}

export function createOptimalPolicy(n: number): ReplacementPolicy {
  return new OptimalReplacement(n);
}
