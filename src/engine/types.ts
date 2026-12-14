/**
 * Shared types for the page-replacement engine.
 *
 * Frame numbers shown to a student start at 1.
 * Every frameIndex in this engine is zero-based, so frame 1 is index 0.
 * Use displayFrame() when writing a sentence or a label.
 */

export type AlgorithmName = "FIFO" | "LRU" | "OPTIMAL";

/** One physical frame. null means the frame is empty. */
export type FrameTable = readonly (number | null)[];

/**
 * "initial" is the empty memory snapshot before any request.
 * A fault that evicts a page still has result "fault"; see `replaced`.
 */
export type AccessResult = "initial" | "hit" | "fault";

export interface SimulationStep {
  /** 0 for the initial snapshot, then 1 for the first request. */
  readonly step: number;
  /** Null only on the initial snapshot. */
  readonly page: number | null;
  readonly result: AccessResult;
  /** True when a resident page was evicted to make room. */
  readonly replaced: boolean;
  /** Memory after this request. */
  readonly frames: FrameTable;
  /** Zero-based frame that holds `page` after this request. Null only for the initial snapshot. */
  readonly frameIndex: number | null;
  readonly evictedPage: number | null;
  readonly explanation: string;
}

export interface SimulationMetrics {
  readonly requests: number;
  readonly hits: number;
  readonly faults: number;
  /** (hits / requests) * 100. Zero when no request has been counted. */
  readonly hitRatio: number;
  /** (faults / requests) * 100. Zero when no request has been counted. */
  readonly faultRatio: number;
}

export interface SimulationResult {
  readonly algorithm: AlgorithmName;
  readonly frameCount: number;
  readonly pages: readonly number[];
  /** steps[0] is empty memory. steps[1] is the first request. */
  readonly steps: readonly SimulationStep[];
  /** Statistics for the full reference string, not a playback cursor. */
  readonly metrics: SimulationMetrics;
}

export interface VictimChoice {
  /** Zero-based index of the frame to overwrite. */
  readonly frameIndex: number;
  /** One clause a student can read. The simulator turns it into a full sentence. */
  readonly reason: string;
}

/**
 * Bookkeeping for one algorithm.
 * The simulator owns the frame table. The policy only tracks the extra
 * information that algorithm needs, such as arrival order or last use.
 */
export interface ReplacementPolicy {
  readonly name: AlgorithmName;
  /** A resident page was referenced. FIFO ignores this. LRU records the time. */
  onHit(frameIndex: number, step: number): void;
  /** A page was loaded into this frame, either into an empty slot or after eviction. */
  onLoad(frameIndex: number, step: number): void;
  /**
   * Memory is full. Return the frame to overwrite.
   * `upcoming` is the rest of the reference string, which only Optimal reads.
   */
  selectVictim(frames: FrameTable, upcoming: readonly number[]): VictimChoice;
}

/** Frame 0 in the engine is frame 1 on screen. */
export function displayFrame(frameIndex: number): number {
  return frameIndex + 1;
}
