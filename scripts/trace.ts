import { formatTrace, runSimulation } from "../src/engine/simulator.ts";
import { BELADY_PAGES, COMPARISON_PAGES } from "../src/engine/sequences.ts";

function show(
  title: string,
  pages: readonly number[],
  frameCount: number,
  algorithm: string,
): void {
  console.log(`\n${title}`);
  console.log(formatTrace(runSimulation(pages, frameCount, algorithm)));
}

show("Comparison string, FIFO, 3 frames", COMPARISON_PAGES, 3, "FIFO");
show("Comparison string, LRU, 3 frames", COMPARISON_PAGES, 3, "LRU");
show("Comparison string, OPTIMAL, 3 frames", COMPARISON_PAGES, 3, "OPTIMAL");
show("Belady string, FIFO, 3 frames", BELADY_PAGES, 3, "FIFO");
show("Belady string, FIFO, 4 frames", BELADY_PAGES, 4, "FIFO");
