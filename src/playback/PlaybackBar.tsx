import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { Session } from "../session/useSession.ts";
import { playOutcome, primeSound, setSoundEnabled, useSoundEnabled } from "../session/sound.ts";

export function PlaybackBar({ lab }: { lab: Session }) {
  const length = lab.activeRun.steps.length;
  const atEnd = lab.cursor >= length - 1;
  const atStart = lab.cursor === 0;
  const soundOn = useSoundEnabled();

  function gesture(action: () => void) {
    primeSound();
    action();
  }

  return (
    <div className="playback">
      <div className="playback-main">
        <button type="button" className="lab-btn lab-btn-play" onClick={() => gesture(lab.play)} disabled={!lab.canRun}>
          {lab.playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {lab.playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          className="lab-btn"
          onClick={() => gesture(lab.step)}
          disabled={!lab.canRun || (!lab.dirty && atEnd)}
        >
          Step
        </button>
        <button
          type="button"
          className="lab-btn"
          onClick={() => gesture(lab.back)}
          disabled={!lab.canRun || (!lab.dirty && atStart)}
        >
          Back
        </button>
        <button
          type="button"
          className="lab-btn"
          onClick={() => gesture(lab.reset)}
          disabled={atStart && !lab.playing}
        >
          <RotateCcw size={14} aria-hidden="true" />
          Reset
        </button>
      </div>
      <div className="playback-side">
      <button type="button" className="lab-btn" onClick={() => gesture(lab.run)} disabled={!lab.canRun}>
        Run
      </button>
      <label className="inline-flex items-center gap-2 text-[13px]">
        Speed
        <select
          className="lab-select"
          value={lab.speedMs}
          onChange={(event) => lab.setSpeedMs(Number(event.target.value))}
        >
          <option value={1200}>Slow</option>
          <option value={700}>Normal</option>
          <option value={350}>Fast</option>
        </select>
      </label>
      <button
        type="button"
        className={soundOn ? "lab-btn lab-btn-active" : "lab-btn"}
        aria-pressed={soundOn}
        aria-label={soundOn ? "Sound on" : "Sound off"}
        onClick={() => {
          primeSound();
          const next = !soundOn;
          setSoundEnabled(next);
          if (next) playOutcome("hit");
        }}
      >
        {soundOn ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
        Sound
      </button>
      </div>
    </div>
  );
}
