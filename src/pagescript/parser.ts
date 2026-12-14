/**
 * PageScript is a configuration language: one command per line.
 * It is not a programming language. Invalid scripts are rejected.
 * Nothing here guesses a missing value or rewrites the text.
 */

import type { AlgorithmName } from "../engine/types.ts";
import { MAX_PAGE_COUNT } from "../engine/validate.ts";

export interface PageScriptProgram {
  readonly frameCount: number;
  readonly pages: readonly number[];
  readonly mode: "use" | "compare";
  readonly algorithms: readonly AlgorithmName[];
}

export interface ScriptDiagnostic {
  /** 1-based line in the editor. */
  readonly line: number;
  /** Includes the "Line N:" prefix. */
  readonly message: string;
}

export type ParseResult =
  | { readonly ok: true; readonly program: PageScriptProgram }
  | { readonly ok: false; readonly error: ScriptDiagnostic };

type Command =
  | { readonly type: "frames"; readonly value: number }
  | { readonly type: "pages"; readonly values: readonly number[] }
  | { readonly type: "use"; readonly algorithm: AlgorithmName }
  | { readonly type: "compare"; readonly algorithms: readonly AlgorithmName[] };

const COMMANDS = ["frames", "pages", "use", "compare"] as const;

export function parsePageScript(source: string): ParseResult {
  const lines = source.split(/\r?\n/);
  let frameCount: number | null = null;
  let pages: readonly number[] | null = null;
  let mode: "use" | "compare" | null = null;
  let algorithms: readonly AlgorithmName[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const text = stripComment(lines[index]).trim();
    if (text === "") continue;

    const read = readCommand(text);
    if (!read.ok) return fail(lineNumber, read.message);

    if (read.command.type === "frames") {
      if (frameCount !== null) return fail(lineNumber, "Duplicate frames command.");
      frameCount = read.command.value;
      continue;
    }

    if (read.command.type === "pages") {
      if (pages !== null) return fail(lineNumber, "Duplicate pages command.");
      pages = read.command.values;
      continue;
    }

    if (mode !== null) {
      if (mode === read.command.type) {
        return fail(lineNumber, `Duplicate ${mode} command.`);
      }
      return fail(lineNumber, "A script cannot contain both use and compare.");
    }

    mode = read.command.type;
    algorithms = read.command.type === "use"
      ? [read.command.algorithm]
      : read.command.algorithms;
  }

  const reportAt = lastNonEmptyLine(lines);

  if (frameCount === null) return fail(reportAt, "Expected a frames command.");
  if (pages === null) return fail(reportAt, "Expected a pages command.");
  if (mode === null) return fail(reportAt, "Expected either 'use' or 'compare'.");

  return {
    ok: true,
    program: { frameCount, pages, mode, algorithms },
  };
}

function readCommand(text: string): { ok: true; command: Command } | { ok: false; message: string } {
  const tokens = text.split(/\s+/);
  const keyword = tokens[0]?.toLowerCase();

  if (keyword === "frames") return readFrames(tokens);
  if (keyword === "pages") return readPages(tokens);
  if (keyword === "use") return readUse(tokens);
  if (keyword === "compare") return readCompare(tokens);

  return {
    ok: false,
    message: `Unknown command. Use ${COMMANDS.join(", ")}.`,
  };
}

function readFrames(tokens: readonly string[]): { ok: true; command: Command } | { ok: false; message: string } {
  if (tokens.length !== 2) {
    return { ok: false, message: "The frames command takes one number." };
  }

  if (!/^\d+$/.test(tokens[1])) {
    return { ok: false, message: "Frame count must be between 1 and 10." };
  }

  const value = Number(tokens[1]);
  if (!Number.isInteger(value) || value < 1 || value > 10) {
    return { ok: false, message: "Frame count must be between 1 and 10." };
  }

  return { ok: true, command: { type: "frames", value } };
}

function readPages(tokens: readonly string[]): { ok: true; command: Command } | { ok: false; message: string } {
  const values: number[] = [];

  for (const token of tokens.slice(1)) {
    const page = readPage(token);
    if (page === null) {
      return { ok: false, message: "Page values must be non-negative integers." };
    }
    values.push(page);
  }

  if (values.length === 0) {
    return { ok: false, message: "Page sequence cannot be empty." };
  }

  if (values.length > MAX_PAGE_COUNT) {
    return { ok: false, message: `A script can list at most ${MAX_PAGE_COUNT} pages.` };
  }

  return { ok: true, command: { type: "pages", values } };
}

function readUse(tokens: readonly string[]): { ok: true; command: Command } | { ok: false; message: string } {
  if (tokens.length !== 2) {
    return { ok: false, message: "use takes one algorithm. Use compare to run more than one." };
  }

  const algorithm = readAlgorithm(tokens[1]);
  if (algorithm === null) {
    return { ok: false, message: "Unknown algorithm. Use FIFO, LRU, or OPTIMAL." };
  }

  return { ok: true, command: { type: "use", algorithm } };
}

function readCompare(tokens: readonly string[]): { ok: true; command: Command } | { ok: false; message: string } {
  const names = tokens.slice(1);
  if (names.length < 2) {
    return { ok: false, message: "compare needs at least two algorithms." };
  }

  const algorithms: AlgorithmName[] = [];
  for (const name of names) {
    const algorithm = readAlgorithm(name);
    if (algorithm === null) {
      return { ok: false, message: "Unknown algorithm. Use FIFO, LRU, or OPTIMAL." };
    }
    if (algorithms.includes(algorithm)) {
      return { ok: false, message: `${algorithm} is listed more than once.` };
    }
    algorithms.push(algorithm);
  }

  return { ok: true, command: { type: "compare", algorithms } };
}

function readPage(token: string): number | null {
  if (!/^\d+$/.test(token)) return null;
  const value = Number(token);
  if (!Number.isSafeInteger(value) || value < 0) return null;
  return value;
}

function readAlgorithm(token: string): AlgorithmName | null {
  const name = token.toUpperCase();
  if (name === "FIFO" || name === "LRU" || name === "OPTIMAL") return name;
  return null;
}

function stripComment(line: string): string {
  const mark = line.indexOf("#");
  return mark === -1 ? line : line.slice(0, mark);
}

function lastNonEmptyLine(lines: readonly string[]): number {
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (lines[index].trim() !== "") return index + 1;
  }
  return 1;
}

function fail(line: number, message: string): ParseResult {
  return { ok: false, error: { line, message: `Line ${line}: ${message}` } };
}
