/**
 * Turns a parsed script into engine results.
 * compare runs each named algorithm on the same pages and frame count.
 */

import { runSimulation } from "../engine/simulator.ts";
import type { SimulationResult } from "../engine/types.ts";
import type { PageScriptProgram } from "./parser.ts";

export function runProgram(program: PageScriptProgram): SimulationResult[] {
  return program.algorithms.map((algorithm) =>
    runSimulation(program.pages, program.frameCount, algorithm),
  );
}
