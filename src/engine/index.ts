export type {
  AccessResult,
  AlgorithmName,
  FrameTable,
  ReplacementPolicy,
  SimulationMetrics,
  SimulationResult,
  SimulationStep,
} from "./types.ts";
export { displayFrame } from "./types.ts";

export { FifoReplacement } from "./algorithms/fifo/fifo.ts";
export { LruReplacement } from "./algorithms/lru/lru.ts";
export { computeMetrics, formatPercent, metricsUpTo } from "./metrics.ts";
export { OptimalReplacement } from "./algorithms/optimal/optimal.ts";
export { createFifoPolicy, createLruPolicy, createOptimalPolicy } from "./policies.ts";
export { BELADY_PAGES, COMPARISON_PAGES } from "./sequences.ts";
export {
  formatTrace,
  normalizeAlgorithm,
  resetCursor,
  runSimulation,
  stepBack,
  stepForward,
} from "./simulator.ts";
export { assertSimulationInput, SimulationInputError } from "./validate.ts";
