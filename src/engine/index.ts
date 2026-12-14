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

export { createFifoPolicy } from "./fifo.ts";
export { createLruPolicy } from "./lru.ts";
export { computeMetrics, formatPercent, metricsUpTo } from "./metrics.ts";
export { createOptimalPolicy } from "./optimal.ts";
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
