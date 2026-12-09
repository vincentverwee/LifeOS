// Pure: 303 ear training — what each level asks, scoring, unlocks and the streak.
// Nothing about progress is stored except the finished rounds (AcidTrainingRound).
import { midiOf, randomSteps, rng, type Knob, type ScaleName, type Step } from "./acid";

export type TrainingMode = "notes" | "sound";
export const MAX_LEVEL: Record<TrainingMode, number> = { notes: 4, sound: 2 };

/** A round at or above this share counts towards the next level. */
export const PASS_SHARE = 0.8;
/** Of the last WINDOW rounds at a level, this many passes open the next one. */
export const PASSES_NEEDED = 3;
export const WINDOW = 5;

export type NotesLevel = { length: number; gaps: boolean; accents: boolean; octaves: boolean };

/** Notes mode: what each level plays (and so scores). */
export const NOTES_LEVELS: Record<number, NotesLevel> = {
  1: { length: 4, gaps: false, accents: false, octaves: false },
  2: { length: 8, gaps: true, accents: false, octaves: false },
  3: { length: 8, gaps: true, accents: true, octaves: true },
  4: { length: 16, gaps: true, accents: true, octaves: true },
};

/** Sound mode: the knobs each level asks about. */
export const SOUND_LEVELS: Record<number, Knob[]> = {
  1: ["cutoff", "resonance"],
  2: ["cutoff", "resonance", "envMod", "decay"],
};

export function notesTarget(level: number, seed: number, root: number, scale: ScaleName): Step[] {
  return randomSteps(seed, { root, scale, ...NOTES_LEVELS[level] });
}

// ── Scoring ──

export type StepMark = { gate?: boolean; pitch?: boolean; accent?: boolean; slide?: boolean };
export type Score = { correct: number; total: number };

/**
 * Only what the level tests counts. Gate: every step (level ≥ 2). Pitch, accent and
 * slide: only on the target's "note" steps — rests and ties have none — so a run of
 * correct rests can't pad the score.
 */
export function scoreNotes(target: Step[], answer: Step[], level: number): Score & { marks: StepMark[] } {
  const { length, accents } = NOTES_LEVELS[level];
  let correct = 0;
  let total = 0;
  const marks: StepMark[] = [];
  const add = (mark: StepMark, field: keyof StepMark, ok: boolean) => {
    mark[field] = ok;
    total++;
    if (ok) correct++;
  };
  for (let i = 0; i < length; i++) {
    const t = target[i];
    const a = answer[i];
    const mark: StepMark = {};
    if (level >= 2) add(mark, "gate", a.gate === t.gate);
    if (t.gate === "note") {
      add(mark, "pitch", a.gate === "note" && midiOf(a) === midiOf(t));
      if (accents) {
        add(mark, "accent", a.accent === t.accent);
        add(mark, "slide", a.slide === t.slide);
      }
    }
    marks.push(mark);
  }
  return { correct, total, marks };
}

export type Bucket = "low" | "mid" | "high";
export const BUCKETS: Bucket[] = ["low", "mid", "high"];
const CENTRES: Record<Bucket, number> = { low: 17, mid: 50, high: 83 };

export function bucketOf(v: number): Bucket {
  return v < 34 ? "low" : v <= 66 ? "mid" : "high";
}

/** Hidden knob values for a sound round: a bucket's centre ± 8, never near an edge. */
export function soundTarget(level: number, seed: number): Partial<Record<Knob, number>> {
  const r = rng(seed);
  return Object.fromEntries(
    SOUND_LEVELS[level].map((k) => [k, CENTRES[BUCKETS[Math.floor(r() * 3)]] + Math.round(r() * 16 - 8)]),
  );
}

export function scoreSound(target: Partial<Record<Knob, number>>, answer: Partial<Record<Knob, Bucket>>, level: number): Score {
  const knobs = SOUND_LEVELS[level];
  return { correct: knobs.filter((k) => answer[k] === bucketOf(target[k]!)).length, total: knobs.length };
}

// ── Progress (derived from rounds) ──

export type Round = { mode: TrainingMode; level: number; correct: number; total: number; playedOn: string };

export const passed = (r: Pick<Round, "correct" | "total">) => r.correct / r.total >= PASS_SHARE;

/** The highest open level: n + 1 opens once PASSES_NEEDED of the last WINDOW rounds at n passed. `rounds` newest first. */
export function unlockedLevel(rounds: Round[], mode: TrainingMode): number {
  let level = 1;
  while (level < MAX_LEVEL[mode]) {
    const recent = rounds.filter((r) => r.mode === mode && r.level === level).slice(0, WINDOW);
    if (recent.filter(passed).length < PASSES_NEEDED) break;
    level++;
  }
  return level;
}

function prevDay(key: string): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Days in a row with at least one round (either mode), back from today — or from yesterday while today has none yet. */
export function trainingStreak(days: Iterable<string>, todayKey: string): number {
  const set = new Set(days);
  let day = set.has(todayKey) ? todayKey : prevDay(todayKey);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = prevDay(day);
  }
  return n;
}
