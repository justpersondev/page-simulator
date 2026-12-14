import type { SimulationStep } from "../engine/types.ts";
import { displayFrame } from "../engine/types.ts";

export type ResultKind = "hit" | "fault" | "replace" | "start";
export type FrameKind = ResultKind | "empty" | "resident";

export function resultKind(step: SimulationStep): ResultKind {
  if (step.result === "initial") return "start";
  if (step.result === "hit") return "hit";
  if (step.replaced) return "replace";
  return "fault";
}

export function resultLabel(kind: ResultKind): string {
  if (kind === "hit") return "Hit";
  if (kind === "fault") return "Fault";
  if (kind === "replace") return "Replaced";
  return "Start";
}

export function tagClass(kind: FrameKind): string {
  if (kind === "hit") return "tag tag-hit";
  if (kind === "fault") return "tag tag-fault";
  if (kind === "replace") return "tag tag-replace";
  if (kind === "empty") return "tag tag-empty";
  return "tag tag-resident";
}

export function framePresentation(step: SimulationStep, frameIndex: number): {
  kind: FrameKind;
  label: string;
  current: boolean;
} {
  const page = step.frames[frameIndex];
  const current = step.frameIndex === frameIndex && step.result !== "initial";

  if (page === null) return { kind: "empty", label: "Empty", current: false };
  if (!current) return { kind: "resident", label: "Resident", current: false };
  if (step.result === "hit") return { kind: "hit", label: "Hit", current: true };
  if (step.replaced) return { kind: "replace", label: "Replaced", current: true };
  return { kind: "fault", label: "Loaded", current: true };
}

export function countPhrase(count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`;
}

export function formatRatio(ratio: number): string {
  const rounded = Math.round(ratio * 100) / 100;
  return `${rounded}%`;
}

export function formatMemory(frames: readonly (number | null)[]): string {
  return frames.map((frame) => (frame === null ? "–" : String(frame))).join(" ");
}

export function formatFrame(frameIndex: number | null): string {
  if (frameIndex === null) return "–";
  return String(displayFrame(frameIndex));
}

export function travelNarration(step: SimulationStep): {
  title: string;
  say: string;
  note: string;
} {
  const frame = step.frameIndex === null ? null : displayFrame(step.frameIndex);
  if (step.page === null || frame === null) {
    return narration(step, "FIFO");
  }
  if (step.result === "hit") {
    return {
      title: `Page ${step.page} is on its way`,
      say: `The process asks for page ${step.page}. Follow it into frame ${frame}, where that page is already stored.`,
      note: "If the page is already in RAM, the request is a hit and nothing is removed.",
    };
  }
  if (step.replaced) {
    return {
      title: `Page ${step.page} needs a free frame`,
      say: `RAM is full. Page ${step.evictedPage} is leaving frame ${frame}. Page ${step.page} is coming in to take its place.`,
      note: "The chip marked Out is the page being removed.",
    };
  }
  return {
    title: `Page ${step.page} is entering an empty frame`,
    say: `Page ${step.page} is not in RAM. Follow it into empty frame ${frame}. No page has to leave.`,
    note: "The frame fills when the page arrives.",
  };
}

export function narration(step: SimulationStep, algorithm: string): {
  title: string;
  say: string;
  note: string;
} {
  if (step.result === "initial" || step.page === null || step.frameIndex === null) {
    return {
      title: "RAM is empty",
      say: "No page has been requested. Press Play. Each page number travels into a frame, one request at a time.",
      note: "An empty frame is free. A page is removed only when every frame is already full.",
    };
  }
  const frame = displayFrame(step.frameIndex);
  if (step.result === "hit") {
    return {
      title: `Page ${step.page} arrives — hit`,
      say: `Page ${step.page} is already in frame ${frame}, so this request is a hit. Nothing enters and nothing leaves.`,
      note: "A hit means the page was found in RAM.",
    };
  }
  if (!step.replaced) {
    return {
      title: `Page ${step.page} arrives — fault, empty frame`,
      say: `Page ${step.page} is not in RAM. Frame ${frame} is empty, so the page is loaded there. No page is removed.`,
      note: "A fault into an empty frame still counts as a page fault.",
    };
  }
  return {
    title: `Page ${step.page} arrives — fault, page removed`,
    say: step.explanation,
    note: `${algorithm} chose frame ${frame}. Page ${step.evictedPage} leaves, and page ${step.page} takes its place.`,
  };
}

export function beladySummary(faults3: number, faults4: number): string {
  if (faults4 > faults3) {
    return `FIFO produced ${faults4} faults with 4 frames and ${faults3} faults with 3 frames. More frames caused more faults. This is Belady's anomaly.`;
  }
  if (faults3 > faults4) {
    return `FIFO produced ${faults3} faults with 3 frames and ${faults4} faults with 4 frames.`;
  }
  return `FIFO produced ${faults3} faults with both 3 and 4 frames.`;
}

export function fewestFaultText(runs: readonly { algorithm: string; metrics: { faults: number } }[]): string {
  const best = Math.min(...runs.map((run) => run.metrics.faults));
  const names = runs.filter((run) => run.metrics.faults === best).map((run) => run.algorithm);
  if (names.length === runs.length) {
    return `All selected algorithms finish with ${best} page faults.`;
  }
  const verb = names.length === 1 ? "has" : "have";
  return `${names.join(" and ")} ${verb} the fewest page faults (${best}).`;
}
