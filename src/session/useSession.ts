/**
 * Editor text, the last successful run, and the playback cursor.
 * The cursor only indexes the history. It does not run the algorithms again.
 */

import { useEffect, useMemo, useState } from "react";
import { resetCursor, runSimulation, stepBack, stepForward } from "../engine/simulator.ts";
import type { AlgorithmName, SimulationResult } from "../engine/types.ts";
import { BASIC_FIFO_SCRIPT, exampleById } from "../script/examples.ts";
import type { ExampleId } from "../script/examples.ts";
import { parseScript } from "../script/parser.ts";
import type { ScriptDiagnostic } from "../script/parser.ts";
import { runProgram } from "../script/run.ts";

interface AppliedScript {
  readonly source: string;
  readonly mode: "use" | "compare";
  readonly frameCount: number;
  readonly pages: readonly number[];
  readonly algorithms: readonly AlgorithmName[];
  readonly runs: readonly SimulationResult[];
}

function applySource(source: string): AppliedScript | null {
  const parsed = parseScript(source);
  if (!parsed.ok) return null;
  return {
    source,
    mode: parsed.program.mode,
    frameCount: parsed.program.frameCount,
    pages: parsed.program.pages,
    algorithms: parsed.program.algorithms,
    runs: runProgram(parsed.program),
  };
}

function loadInitial(): AppliedScript {
  const applied = applySource(BASIC_FIFO_SCRIPT);
  if (!applied) throw new Error("The default PageScript example is invalid.");
  return applied;
}

const INITIAL = loadInitial();

export function useSession() {
  const [script, setScript] = useState(BASIC_FIFO_SCRIPT);
  const [applied, setApplied] = useState<AppliedScript>(INITIAL);
  const [cursor, setCursor] = useState(resetCursor());
  const [active, setActive] = useState<AlgorithmName>(INITIAL.algorithms[0]);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(700);
  const [comparisonRuns, setComparisonRuns] = useState<readonly SimulationResult[] | null>(null);
  const [exampleId, setExampleId] = useState<ExampleId | "">("basic-fifo");

  const parsed = useMemo(() => parseScript(script), [script]);
  const error: ScriptDiagnostic | null = parsed.ok ? null : parsed.error;
  const dirty = script !== applied.source;
  const activeRun = applied.runs.find((run) => run.algorithm === active) ?? applied.runs[0];

  useEffect(() => {
    if (!playing) return;
    const length = applied.runs[0].steps.length;
    if (cursor >= length - 1) return;
    const timer = window.setTimeout(() => {
      const next = stepForward(length, cursor);
      setCursor(next);
      if (next >= length - 1) setPlaying(false);
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, cursor, speedMs, applied]);

  function updateScript(next: string) {
    setScript(next);
    setExampleId((current) => (current !== "" && exampleById(current).script === next ? current : ""));
    if (next !== applied.source) setComparisonRuns(null);
    if (!parseScript(next).ok) setPlaying(false);
  }

  function commit(source: string): AppliedScript | null {
    const next = applySource(source);
    if (!next) return null;
    setApplied(next);
    setComparisonRuns(null);
    setActive(next.algorithms[0]);
    return next;
  }

  function run() {
    setPlaying(false);
    if (!parsed.ok) return;
    if (!dirty) {
      setCursor(applied.runs[0].steps.length - 1);
      return;
    }
    const next = commit(script);
    if (!next) return;
    setCursor(next.runs[0].steps.length - 1);
  }

  function step() {
    setPlaying(false);
    if (!parsed.ok) return;
    if (dirty) {
      const next = commit(script);
      if (!next) return;
      setCursor(Math.min(1, next.runs[0].steps.length - 1));
      return;
    }
    setCursor((current) => stepForward(applied.runs[0].steps.length, current));
  }

  function back() {
    setPlaying(false);
    if (!parsed.ok) return;
    if (dirty) {
      const next = commit(script);
      if (!next) return;
      setCursor(resetCursor());
      return;
    }
    setCursor((current) => stepBack(applied.runs[0].steps.length, current));
  }

  function play() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (!parsed.ok) return;
    if (dirty) {
      const next = commit(script);
      if (!next) return;
      setCursor(resetCursor());
      setPlaying(true);
      return;
    }
    if (cursor >= applied.runs[0].steps.length - 1) setCursor(resetCursor());
    setPlaying(true);
  }

  function reset() {
    setPlaying(false);
    setCursor(resetCursor());
  }

  function loadExample(id: ExampleId) {
    const example = exampleById(id);
    setExampleId(id);
    setScript(example.script);
    setPlaying(false);
    const next = commit(example.script);
    if (!next) return;
    setCursor(resetCursor());
  }

  function compareAll() {
    if (dirty) return;
    const runs = (["FIFO", "LRU", "OPTIMAL"] as const).map((algorithm) =>
      runSimulation(applied.pages, applied.frameCount, algorithm),
    );
    setComparisonRuns(runs);
  }

  return {
    script,
    setScript: updateScript,
    error,
    dirty,
    applied,
    activeRun,
    cursor,
    setCursor,
    active,
    setActive,
    playing,
    speedMs,
    setSpeedMs,
    comparisonRuns,
    exampleId,
    showBelady: exampleId === "belady" && script === applied.source,
    canRun: parsed.ok,
    run,
    step,
    back,
    play,
    reset,
    loadExample,
    compareAll,
  };
}

export type Session = ReturnType<typeof useSession>;
