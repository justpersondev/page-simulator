import { describe, expect, it } from "vitest";
import { BELADY_PAGES, COMPARISON_PAGES } from "../../src/engine/sequences.ts";
import { BASIC_FIFO_SCRIPT, BASIC_LRU_SCRIPT, BASIC_OPTIMAL_SCRIPT, BELADY_SCRIPT, COMPARISON_SCRIPT, EXAMPLES } from "../../src/pagescript/examples.ts";
import { parsePageScript } from "../../src/pagescript/parser.ts";
import { runProgram } from "../../src/pagescript/run.ts";

describe("PageScript parser", () => {
  it("parses a FIFO script and ignores comments and blank lines", () => {
    const result = parsePageScript(`
# First simulation

frames 3
pages 7 0 1 2 0 # inline note
use fifo
`);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.program).toEqual({
      frameCount: 3,
      pages: [7, 0, 1, 2, 0],
      mode: "use",
      algorithms: ["FIFO"],
    });
  });

  it("parses compare in any command order", () => {
    const result = parsePageScript(`compare LRU optimal
pages 1 2
frames 10
`);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.program.mode).toBe("compare");
    expect(result.program.algorithms).toEqual(["LRU", "OPTIMAL"]);
    expect(result.program.frameCount).toBe(10);
  });

  it("rejects a frame count outside 1 to 10", () => {
    const result = parsePageScript("frames 0\npages 1\nuse FIFO\n");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.line).toBe(1);
    expect(result.error.message).toBe("Line 1: Frame count must be between 1 and 10.");
  });

  it("rejects a page list longer than 100", () => {
    const pages = Array.from({ length: 101 }, () => "1").join(" ");
    const result = parsePageScript(`frames 3\npages ${pages}\nuse FIFO\n`);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe("Line 2: A script can list at most 100 pages.");
  });

  it("rejects an empty page sequence", () => {
    const result = parsePageScript("frames 3\npages\nuse FIFO\n");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toEqual({
      line: 2,
      message: "Line 2: Page sequence cannot be empty.",
    });
  });

  it("rejects a negative page without changing it", () => {
    const result = parsePageScript("frames 2\npages 1 -3 4\nuse FIFO\n");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe("Line 2: Page values must be non-negative integers.");
  });

  it("rejects an unknown algorithm", () => {
    const result = parsePageScript("frames 2\npages 1 2\nuse CLOCK\n");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.line).toBe(3);
    expect(result.error.message).toBe(
      "Line 3: Unknown algorithm. Use FIFO, LRU, or OPTIMAL.",
    );
  });

  it("rejects a script that has neither use nor compare", () => {
    const result = parsePageScript("frames 2\npages 1 2\n");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe("Line 2: Expected either 'use' or 'compare'.");
  });

  it("rejects use and compare together", () => {
    const result = parsePageScript("frames 2\npages 1 2\nuse FIFO\ncompare FIFO LRU\n");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      "Line 4: A script cannot contain both use and compare.",
    );
  });

  it("rejects duplicate commands and a repeated compare name", () => {
    const duplicateFrames = parsePageScript("frames 2\nframes 3\npages 1\nuse FIFO\n");
    expect(duplicateFrames.ok).toBe(false);
    if (!duplicateFrames.ok) {
      expect(duplicateFrames.error.message).toBe("Line 2: Duplicate frames command.");
    }

    const duplicateName = parsePageScript("frames 2\npages 1 2\ncompare FIFO fifo\n");
    expect(duplicateName.ok).toBe(false);
    if (!duplicateName.ok) {
      expect(duplicateName.error.message).toBe("Line 3: FIFO is listed more than once.");
    }
  });

  it("rejects compare with one algorithm", () => {
    const result = parsePageScript("frames 2\npages 1\ncompare FIFO\n");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe("Line 3: compare needs at least two algorithms.");
  });

  it("loads every built-in example", () => {
    expect(EXAMPLES.map((example) => example.label)).toEqual([
      "Basic FIFO",
      "Basic LRU",
      "Basic Optimal",
      "Algorithm Comparison",
      "Belady's Anomaly",
    ]);

    for (const example of EXAMPLES) {
      const result = parsePageScript(example.script);
      expect(result.ok, example.id).toBe(true);
    }

    expect(BASIC_FIFO_SCRIPT).toBe(BELADY_SCRIPT);
  });
});

describe("example scripts against the engine", () => {
  it("runs the comparison example to the published fault counts", () => {
    const parsed = parsePageScript(COMPARISON_SCRIPT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.program.pages).toEqual([...COMPARISON_PAGES]);
    const runs = runProgram(parsed.program);
    expect(runs.map((run) => [run.algorithm, run.metrics.faults])).toEqual([
      ["FIFO", 15],
      ["LRU", 12],
      ["OPTIMAL", 9],
    ]);
  });

  it("runs LRU and Optimal alone on the same pages as Basic FIFO", () => {
    const lru = parsePageScript(BASIC_LRU_SCRIPT);
    const optimal = parsePageScript(BASIC_OPTIMAL_SCRIPT);
    expect(lru.ok && optimal.ok).toBe(true);
    if (!lru.ok || !optimal.ok) return;
    expect(runProgram(lru.program).map((run) => [run.algorithm, run.metrics.faults])).toEqual([["LRU", 10]]);
    expect(runProgram(optimal.program).map((run) => [run.algorithm, run.metrics.faults])).toEqual([
      ["OPTIMAL", 7],
    ]);
  });

  it("runs the Belady script at 3 frames and the same pages at 4 frames", () => {
    const parsed = parsePageScript(BELADY_SCRIPT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.program.pages).toEqual([...BELADY_PAGES]);
    const three = runProgram(parsed.program);
    expect(three[0]?.metrics.faults).toBe(9);

    const four = parsePageScript(BELADY_SCRIPT.replace("frames 3", "frames 4"));
    expect(four.ok).toBe(true);
    if (!four.ok) return;
    expect(runProgram(four.program)[0]?.metrics.faults).toBe(10);
  });
});
