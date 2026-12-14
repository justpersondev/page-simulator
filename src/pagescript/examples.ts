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

export const BASIC_FIFO_SCRIPT = `frames 3
${pagesLine(BELADY_PAGES)}
use FIFO
`;

export const BASIC_LRU_SCRIPT = `frames 3
${pagesLine(BELADY_PAGES)}
use LRU
`;

export const BASIC_OPTIMAL_SCRIPT = `frames 3
${pagesLine(BELADY_PAGES)}
use OPTIMAL
`;

export const COMPARISON_SCRIPT = `frames 3
${pagesLine(COMPARISON_PAGES)}
compare FIFO LRU OPTIMAL
`;

export const BELADY_SCRIPT = `# The lab also runs these pages with 4 frames.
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
