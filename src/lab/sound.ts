/**
 * Short synthesized cues. No audio files.
 * A hit rises, an empty-frame fault is a single soft tone,
 * and a replacement falls then settles. Sound never carries the result alone.
 */

import { useSyncExternalStore } from "react";
import type { ResultKind } from "./format.ts";

const STORAGE_KEY = "pagescript-sound";

let context: AudioContext | null = null;
let enabled = readEnabled();
const listeners = new Set<() => void>();

function readEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function writeEnabled(next: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {
    // Private mode can reject storage. The in-memory flag still works.
  }
}

function audio(): AudioContext {
  if (!context) context = new AudioContext();
  return context;
}

export function primeSound() {
  const ctx = audio();
  if (ctx.state === "suspended") void ctx.resume();
}

export function soundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(next: boolean) {
  enabled = next;
  writeEnabled(next);
  if (next) primeSound();
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, soundEnabled, () => true);
}

function tone(
  ctx: AudioContext,
  freq: number,
  at: number,
  duration: number,
  type: OscillatorType,
  peak: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

/** The page leaves the process and travels toward RAM. */
export function playTravel() {
  if (!enabled) return;
  const ctx = audio();
  if (ctx.state !== "running") return;
  const length = Math.floor(ctx.sampleRate * 0.16);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(420, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.14);
  filter.Q.value = 0.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

/** The outcome, once the page has reached its frame. */
export function playOutcome(kind: ResultKind) {
  if (!enabled || kind === "start") return;
  const ctx = audio();
  if (ctx.state !== "running") return;
  const now = ctx.currentTime;
  if (kind === "hit") {
    tone(ctx, 523.25, now, 0.09, "sine", 0.05);
    tone(ctx, 659.25, now + 0.07, 0.12, "sine", 0.045);
    return;
  }
  if (kind === "fault") {
    tone(ctx, 392, now, 0.14, "triangle", 0.05);
    return;
  }
  tone(ctx, 196, now, 0.12, "sine", 0.06);
  tone(ctx, 523.25, now + 0.09, 0.12, "triangle", 0.045);
}
