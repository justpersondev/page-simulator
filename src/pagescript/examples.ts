/**
 * Built-in scripts. Page lists come from the shared reference strings
 * so the editor and the engine cannot drift apart.
 */

import { BELADY_PAGES, COMPARISON_PAGES } from "../engine/sequences.ts";

export type ExampleId = "basic-fifo" | "basic-lru" | "basic-optimal" | "comparison" | "belady";

export interface ExampleScript {
  readonly id: ExampleId;
  readonly label: string;
  readonly script: string;
}

function pagesLine(pages: readonly number[]): string {
  return `pages ${pages.join(" ")}`;
}

export const BASIC_FIFO_SCRIPT = `# Basic FIFO
frames 3
${pagesLine(BELADY_PAGES)}
use FIFO
`;

export const BASIC_LRU_SCRIPT = `# Basic LRU
# Same pages and frames as Basic FIFO.
frames 3
${pagesLine(BELADY_PAGES)}
use LRU
`;

export const BASIC_OPTIMAL_SCRIPT = `# Basic Optimal
# Same pages and frames as Basic FIFO.
# Optimal is a benchmark. It reads the future reference string.
frames 3
${pagesLine(BELADY_PAGES)}
use OPTIMAL
`;

export const COMPARISON_SCRIPT = `# Algorithm comparison
frames 3
${pagesLine(COMPARISON_PAGES)}
compare FIFO LRU OPTIMAL
`;

export const BELADY_SCRIPT = `# Belady's Anomaly
# FIFO on this string can fault more often with more frames.
# This script is the 3-frame run. The lab also runs 4 frames.
frames 3
${pagesLine(BELADY_PAGES)}
use FIFO
`;

export const EXAMPLES: readonly ExampleScript[] = [
  { id: "basic-fifo", label: "Basic FIFO", script: BASIC_FIFO_SCRIPT },
  { id: "basic-lru", label: "Basic LRU", script: BASIC_LRU_SCRIPT },
  { id: "basic-optimal", label: "Basic Optimal", script: BASIC_OPTIMAL_SCRIPT },
  { id: "comparison", label: "Algorithm Comparison", script: COMPARISON_SCRIPT },
  { id: "belady", label: "Belady's Anomaly", script: BELADY_SCRIPT },
];

export function exampleById(id: ExampleId): ExampleScript {
  const found = EXAMPLES.find((example) => example.id === id);
  if (!found) throw new Error(`Unknown example ${id}.`);
  return found;
}
