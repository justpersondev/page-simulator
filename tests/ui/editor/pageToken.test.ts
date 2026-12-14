import { describe, expect, it } from "vitest";
import { BASIC_FIFO_SCRIPT } from "../../../src/pagescript/examples.ts";
import { pageTokenRange } from "../../../src/ui/editor/pageToken.ts";

describe("pageTokenRange", () => {
  it("marks the first page, not a later copy of the same number", () => {
    const first = pageTokenRange(BASIC_FIFO_SCRIPT, 0);
    const fourth = pageTokenRange(BASIC_FIFO_SCRIPT, 3);
    expect(first).not.toBeNull();
    expect(fourth).not.toBeNull();
    expect(BASIC_FIFO_SCRIPT.slice(first!.from, first!.to)).toBe("1");
    expect(BASIC_FIFO_SCRIPT.slice(fourth!.from, fourth!.to)).toBe("4");
    expect(fourth!.from).toBeGreaterThan(first!.to);
  });

  it("marks the twelfth reference, which is the final 5", () => {
    const last = pageTokenRange(BASIC_FIFO_SCRIPT, 11);
    expect(last).not.toBeNull();
    expect(BASIC_FIFO_SCRIPT.slice(last!.from, last!.to)).toBe("5");
    expect(pageTokenRange(BASIC_FIFO_SCRIPT, 12)).toBeNull();
  });

  it("ignores a number that sits in a comment", () => {
    const source = "pages 7 0 1 # 99\n";
    const third = pageTokenRange(source, 2);
    expect(third).not.toBeNull();
    expect(source.slice(third!.from, third!.to)).toBe("1");
    expect(pageTokenRange(source, 3)).toBeNull();
  });
});
