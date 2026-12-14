import { describe, expect, it } from "vitest";
import { suggestPageScript } from "../../../src/ui/editor/complete.ts";

function labels(before: string): string[] {
  return suggestPageScript(before)?.options.map((option) => option.label) ?? [];
}

describe("suggestPageScript", () => {
  it("offers commands at the start of a line", () => {
    expect(labels("")).toEqual(["frames", "pages", "use", "compare"]);
    expect(labels("fr")).toEqual(["frames", "pages", "use", "compare"]);
    expect(suggestPageScript("fr")?.from).toBe(0);
  });

  it("offers algorithms after use and compare", () => {
    expect(labels("use ")).toEqual(["FIFO", "LRU", "OPTIMAL"]);
    expect(labels("use L")).toEqual(["FIFO", "LRU", "OPTIMAL"]);
    expect(suggestPageScript("use L")?.from).toBe(4);
    expect(labels("compare FIFO ")).toEqual(["LRU", "OPTIMAL"]);
    expect(labels("compare FIFO LR")).toEqual(["LRU", "OPTIMAL"]);
  });

  it("does not complete inside a comment or a page list", () => {
    expect(suggestPageScript("# use ")).toBeNull();
    expect(suggestPageScript("pages 1 2")).toBeNull();
  });
});
