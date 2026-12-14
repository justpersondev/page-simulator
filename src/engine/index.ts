export type {
  AccessResult,
  AlgorithmName,
  FrameTable,
  ReplacementPolicy,
  SimulationMetrics,
  SimulationResult,
  SimulationStep,
  VictimChoice,
} from "./types.ts";
export { displayFrame } from "./types.ts";

export { FifoReplacement, createFifoPolicy } from "./algorithms/fifo/fifo.ts";
export { LruReplacement, createLruPolicy } from "./algorithms/lru/lru.ts";
export { computeMetrics, formatPercent, metricsUpTo } from "./metrics.ts";
export { OptimalReplacement, createOptimalPolicy } from "./algorithms/optimal/optimal.ts";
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
