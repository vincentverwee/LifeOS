"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, Square, X } from "lucide-react";
import { defaultPattern, noteName, rng, type Knob, type Pattern, type Step } from "@/lib/crates/acid";
import { line } from "@/lib/crates/acidLessons";
import {
  BUCKETS,
  MAX_LEVEL,
  NOTES_LEVELS,
  SOUND_LEVELS,
  bucketOf,
  notesTarget,
  scoreNotes,
  scoreSound,
  soundTarget,
  type Bucket,
  type StepMark,
  type TrainingMode,
} from "@/lib/crates/training";
import { saveTrainingRound } from "@/lib/actions/crates";
import { AcidGrid } from "./AcidGrid";
import { KNOB_HELP } from "./Knobs";
import { FullScreen } from "./FullScreen";
import { useAcidSynth } from "./useAcidSynth";

const TRAIN_BPM = 110;
const SCALE = "minor" as const;
/** The line sound rounds play: simple, so the ear goes to the filter. */
const SOUND_LINE = line("A - A A - A C' A - A A - G A A/ C'");

type Result = { correct: number; total: number; marks?: StepMark[] };

function notesRound(level: number, seed: number) {
  const root = Math.floor(rng(seed ^ 0x9e37)() * 12);
  const target = notesTarget(level, seed, root, SCALE);
  const blank: Step[] = target.map(() => ({ note: root, octave: 0, accent: false, slide: false, gate: "note" }));
  return { seed, root, target, answer: blank };
}

const asPattern = (steps: Step[], length: number, root: number, extra: Partial<Pattern> = {}): Pattern => ({
  ...defaultPattern(),
  bpm: TRAIN_BPM,
  steps,
  length,
  root,
  scale: SCALE,
  accent: 70,
  ...extra,
});

function Controls({ mode, level, unlocked }: { mode: TrainingMode; level: number; unlocked: number }) {
  const router = useRouter();
  return (
    <select
      aria-label="Level"
      value={level}
      onChange={(e) => router.push(`/crates/acid/train?mode=${mode}&level=${e.target.value}`)}
      className="field h-11 w-auto px-2 py-0 text-sm"
    >
      {Array.from({ length: MAX_LEVEL[mode] }, (_, i) => i + 1).map((l) => (
        <option key={l} value={l} disabled={l > unlocked}>
          Level {l}
          {l > unlocked ? " 🔒" : ""}
        </option>
      ))}
    </select>
  );
}

/** One ear-training round after another; each checked round is saved (progress is computed from those). */
export function EarTrainer({ mode, level, unlocked, seed }: { mode: TrainingMode; level: number; unlocked: number; seed: number }) {
  return mode === "notes" ? <NotesTrainer level={level} unlocked={unlocked} seed={seed} /> : <SoundTrainer level={level} unlocked={unlocked} seed={seed} />;
}

function useSaveRound(mode: TrainingMode, level: number) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const save = (r: Result) =>
    start(async () => {
      const res = await saveTrainingRound({ mode, level, correct: r.correct, total: r.total });
      setError(res.ok ? null : res.error);
      router.refresh();
    });
  return { save, error };
}

function NotesTrainer({ level, unlocked, seed }: { level: number; unlocked: number; seed: number }) {
  const synth = useAcidSynth();
  const lvl = NOTES_LEVELS[level];
  const [round, setRound] = useState(() => notesRound(level, seed));
  const [result, setResult] = useState<Result | null>(null);
  const [reveal, setReveal] = useState(false);
  const drone = synth.droning; // the hook's, so it goes off with the sound when the app is hidden
  const { save, error } = useSaveRound("notes", level);

  // Level 1 starts with the drone on (on the first Play: audio needs a tap).
  const droneTouched = useRef(level !== 1);
  const play = (half = false) => {
    if (!droneTouched.current) {
      droneTouched.current = true;
      synth.setDrone(24 + round.root);
    }
    synth.start(asPattern(round.target, lvl.length, round.root, { bpm: half ? TRAIN_BPM / 2 : TRAIN_BPM }), 2);
  };
  const toggleDrone = () => {
    droneTouched.current = true;
    synth.setDrone(drone ? null : 24 + round.root);
  };
  const next = () => {
    const r = notesRound(level, Date.now());
    setRound(r);
    setResult(null);
    setReveal(false);
    if (drone) synth.setDrone(24 + r.root);
  };
  const btn = "btn btn-outline flex h-11 items-center justify-center gap-1 px-3 text-sm whitespace-nowrap";

  return (
    <FullScreen>
      <div className="flex shrink-0 flex-wrap items-center gap-1 py-1" data-no-rail>
        <Link href="/crates/acid" aria-label="Close" className="btn btn-ghost flex h-11 w-11 items-center justify-center">
          <X size={18} />
        </Link>
        <Controls mode="notes" level={level} unlocked={unlocked} />
        <span className="px-1 text-sm whitespace-nowrap">
          Root <span className="font-semibold">{noteName(round.root)}</span> minor
        </span>
        <button type="button" onClick={() => (synth.playing ? synth.stop() : play())} className="btn btn-primary flex h-11 items-center gap-1 px-4 text-sm font-semibold">
          {synth.playing ? <Square size={16} /> : <Play size={16} />} {synth.playing ? "Stop" : "Play"}
        </button>
        <button type="button" onClick={() => play(true)} className={btn}>
          Half speed
        </button>
        <button type="button" onClick={() => synth.playNote(36 + round.root)} className={btn}>
          Root
        </button>
        <button type="button" aria-pressed={drone} onClick={toggleDrone} className={`${btn} ${drone ? "btn-primary" : ""}`}>
          Drone
        </button>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          {result && (
            <span aria-live="polite" className="px-2 text-sm font-semibold tabular-nums whitespace-nowrap">
              {result.correct}/{result.total} · {Math.round((result.correct / result.total) * 100)}%
            </span>
          )}
          {result ? (
            <>
              <button type="button" onClick={() => setReveal(!reveal)} className={btn}>
                {reveal ? "My answer" : "Answer"}
              </button>
              <button type="button" onClick={next} className="btn btn-primary h-11 px-4 text-sm font-semibold">
                Next
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                const r = scoreNotes(round.target, round.answer, level);
                setResult(r);
                save(r);
              }}
              className="btn btn-primary h-11 px-4 text-sm font-semibold"
            >
              Check
            </button>
          )}
        </div>
      </div>
      {error && <p className="text-sm text-critical">{error}</p>}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto py-2">
        <div className="my-auto">
        <AcidGrid
          steps={reveal ? round.target : round.answer}
          columns={lvl.length}
          root={round.root}
          scale={SCALE}
          rows={{ octave: lvl.octaves, accent: lvl.accents, slide: lvl.accents, gate: lvl.gaps }}
          current={synth.step}
          marks={result && !reveal ? result.marks : undefined}
          readOnly={result !== null}
          onChange={(answer) => setRound({ ...round, answer })}
          onPreview={(s) => synth.playNote(36 + s.note + 12 * s.octave)}
        />
        </div>
      </div>
      <p className="shrink-0 py-1 text-center text-[12px] text-ink-muted">
        Listen, then rebuild it: {["the notes", "notes and rests (– rest, ~ hold)", "notes, rests, accents and slides", "the whole line"][level - 1]}. Replay as often as you like.
      </p>
    </FullScreen>
  );
}

function SoundTrainer({ level, unlocked, seed: firstSeed }: { level: number; unlocked: number; seed: number }) {
  const synth = useAcidSynth();
  const knobs = SOUND_LEVELS[level];
  const [seed, setSeed] = useState(firstSeed);
  const target = soundTarget(level, seed);
  const [answer, setAnswer] = useState<Partial<Record<Knob, Bucket>>>({});
  const [result, setResult] = useState<Result | null>(null);
  const { save, error } = useSaveRound("sound", level);

  const play = (knobValues: Partial<Pattern>, half = false) =>
    synth.start(asPattern(SOUND_LINE, 16, 9, { ...knobValues, bpm: half ? TRAIN_BPM / 2 : TRAIN_BPM }), 2);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Controls mode="sound" level={level} unlocked={unlocked} />
        <button type="button" onClick={() => (synth.playing ? synth.stop() : play(target))} className="btn btn-primary flex min-h-11 items-center gap-1 px-4 text-sm font-semibold">
          {synth.playing ? <Square size={16} /> : <Play size={16} />} {synth.playing ? "Stop" : "Play"}
        </button>
        <button type="button" onClick={() => play(target, true)} className="btn btn-outline min-h-11 px-3 text-sm">
          Half speed
        </button>
        <button type="button" onClick={() => play({ cutoff: 50, resonance: 50, envMod: 50, decay: 50 })} className="btn btn-outline min-h-11 px-3 text-sm">
          Reference (all mid)
        </button>
      </div>

      <ul className="card-list">
        {knobs.map((k) => (
          <li key={k} className="flex flex-col gap-2 px-4 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium">{KNOB_HELP[k].label}</span>
              {result && (
                <span className={`text-sm ${answer[k] === bucketOf(target[k]!) ? "text-good" : "text-critical"}`}>
                  {answer[k] === bucketOf(target[k]!) ? "✓" : "✗"} it was {bucketOf(target[k]!)}
                </span>
              )}
            </div>
            <p className="text-[13px] text-ink-muted">{KNOB_HELP[k].help}</p>
            <div className="flex gap-1.5" role="radiogroup" aria-label={KNOB_HELP[k].label}>
              {BUCKETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  role="radio"
                  aria-checked={answer[k] === b}
                  disabled={result !== null}
                  onClick={() => setAnswer({ ...answer, [k]: b })}
                  className={`btn min-h-11 flex-1 text-sm capitalize ${answer[k] === b ? "btn-primary" : "btn-outline"}`}
                >
                  {b}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {error && <p className="text-sm text-critical">{error}</p>}
      {result ? (
        <div className="flex items-center gap-3">
          <p className="flex-1 font-semibold" aria-live="polite">
            {result.correct} of {result.total} right
          </p>
          <button
            type="button"
            onClick={() => {
              setSeed(Date.now());
              setAnswer({});
              setResult(null);
            }}
            className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
          >
            Next
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={knobs.some((k) => !answer[k])}
          onClick={() => {
            const r = scoreSound(target, answer, level);
            setResult(r);
            save(r);
          }}
          className="btn btn-primary min-h-11 px-5 text-sm font-semibold"
        >
          Check
        </button>
      )}
    </div>
  );
}
