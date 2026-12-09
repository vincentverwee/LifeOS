// Pure: TB-303 style patterns — the step shape, scales, randomise/mutate, timing
// and the knob → sound mappings the synth (components/crates/useAcidSynth.ts) uses.

export type Gate = "note" | "tie" | "rest";
export type Octave = -1 | 0 | 1;
/** `note` = 0–12 semitones up from C (the 303's 13 keys, C to C); a tie holds the previous note. */
export type Step = { note: number; octave: Octave; accent: boolean; slide: boolean; gate: Gate };

export const WAVES = ["saw", "square"] as const;
export type Wave = (typeof WAVES)[number];

export const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  blues: [0, 3, 5, 6, 7, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
} as const;
export type ScaleName = keyof typeof SCALES;
export const SCALE_NAMES = Object.keys(SCALES) as ScaleName[];

export const KNOBS = ["cutoff", "resonance", "envMod", "decay", "accent", "swing"] as const;
export type Knob = (typeof KNOBS)[number];

export type Pattern = {
  bpm: number;
  /** Always STEPS long; `length` says where it loops. */
  steps: Step[];
  length: number;
  wave: Wave;
  root: number;
  scale: ScaleName;
} & Record<Knob, number>;

export const STEPS = 16;
export const MIN_BPM = 60;
export const MAX_BPM = 200;
export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B", "C"];

/** "A", "C#"… for a note 0–12 (12 = the high C). */
export function noteName(note: number): string {
  return NOTE_NAMES[note] ?? "?";
}

export const REST: Step = { note: 0, octave: 0, accent: false, slide: false, gate: "rest" };

/** A pattern to start from: a root-note groove in A minor. */
export function defaultPattern(): Pattern {
  const steps = Array.from({ length: STEPS }, (_, i): Step =>
    i % 4 === 2 ? { ...REST } : { note: 9, octave: i % 8 === 6 ? 1 : 0, accent: i % 4 === 0, slide: false, gate: "note" },
  );
  return {
    bpm: 130,
    steps,
    length: STEPS,
    wave: "saw",
    root: 9,
    scale: "minor",
    cutoff: 35,
    resonance: 60,
    envMod: 50,
    decay: 40,
    accent: 60,
    swing: 0,
  };
}

// ── Scale lock ──

export function inScale(note: number, root: number, scale: ScaleName): boolean {
  return (SCALES[scale] as readonly number[]).includes((((note - root) % 12) + 12) % 12);
}

/** The keys 0–12 that are in the scale. */
export function scaleNotes(root: number, scale: ScaleName): number[] {
  return Array.from({ length: 13 }, (_, n) => n).filter((n) => inScale(n, root, scale));
}

/** The nearest in-scale key (a tie goes down). */
export function snapToScale(note: number, root: number, scale: ScaleName): number {
  for (let d = 0; d <= 6; d++) {
    if (note - d >= 0 && inScale(note - d, root, scale)) return note - d;
    if (note + d <= 12 && inScale(note + d, root, scale)) return note + d;
  }
  return note;
}

export function snapPattern(steps: Step[], root: number, scale: ScaleName): Step[] {
  return steps.map((s) => ({ ...s, note: snapToScale(s.note, root, scale) }));
}

// ── Randomness (seeded, so tests and replays are stable) ──

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)];

export type RandomOptions = {
  length?: number;
  root?: number;
  scale?: ScaleName;
  /** Rests and ties (off = every step a note). */
  gaps?: boolean;
  /** Accents and slides. */
  accents?: boolean;
  /** Octave jumps. */
  octaves?: boolean;
};

/** A random acid line in the scale: the root most often, ~25 % rests, some ties, accents and slides. */
export function randomSteps(seed: number, o: RandomOptions = {}): Step[] {
  const r = rng(seed);
  const { length = STEPS, root = 9, scale = "minor", gaps = true, accents = true, octaves = true } = o;
  const notes = scaleNotes(root, scale);
  const rootKey = notes.includes(root) ? root : notes[0];
  return Array.from({ length: STEPS }, (_, i): Step => {
    if (i >= length) return { ...REST };
    if (gaps && i > 0 && r() < 0.25) return { ...REST };
    const note = r() < 0.4 ? rootKey : pick(r, notes);
    return {
      note,
      octave: octaves ? (r() < 0.15 ? 1 : r() < 0.08 ? -1 : 0) : 0,
      accent: accents && r() < 0.3,
      slide: accents && r() < 0.2,
      gate: "note",
    };
  }).map((s, i, all) =>
    // A tie only follows a sounding step.
    gaps && i > 0 && i < length && s.gate === "note" && all[i - 1].gate !== "rest" && r() < 0.12
      ? { ...s, gate: "tie", accent: false, slide: false }
      : s,
  );
}

export function randomAcid(seed: number, base: Pattern): Pattern {
  return { ...base, steps: randomSteps(seed, { length: base.length, root: base.root, scale: base.scale }) };
}

// ── Mutate: a few small changes, to learn by tweaking ──

export type MutateAmount = 1 | 2 | 3;

/** Up to `amount` small changes on different steps; stays in scale, never touches length or knobs. */
export function mutate(p: Pattern, amount: MutateAmount, seed: number): { pattern: Pattern; changed: number[] } {
  const r = rng(seed);
  const steps = p.steps.map((s) => ({ ...s }));
  const notes = scaleNotes(p.root, p.scale);
  const free = Array.from({ length: p.length }, (_, i) => i);
  const changed: number[] = [];
  while (changed.length < amount && free.length > 0) {
    const i = free.splice(Math.floor(r() * free.length), 1)[0];
    const s = steps[i];
    if (s.gate === "rest") {
      Object.assign(s, { gate: "note", note: snapToScale(p.root, p.root, p.scale), octave: 0 });
    } else if (s.gate === "tie") {
      s.gate = "note";
    } else {
      const op = Math.floor(r() * 5);
      if (op === 0) {
        const at = notes.indexOf(snapToScale(s.note, p.root, p.scale));
        const next = notes[at + (r() < 0.5 ? -1 : 1)] ?? notes[at - 1] ?? notes[at + 1];
        if (next === undefined) continue;
        s.note = next;
      } else if (op === 1) s.accent = !s.accent;
      else if (op === 2) s.slide = !s.slide;
      else if (op === 3) s.octave = s.octave === 0 ? (r() < 0.5 ? 1 : -1) : 0;
      else Object.assign(s, { gate: i > 0 ? "rest" : "note", accent: false, slide: false });
    }
    changed.push(i);
  }
  return { pattern: { ...p, steps }, changed: changed.sort((a, b) => a - b) };
}

// ── Timing and sound ──

/** Seconds of one 16th note. */
export function stepSeconds(bpm: number): number {
  return 60 / bpm / 4;
}

/** When step i starts, from the start of the loop; swing pushes the off-beat 16ths up to half a step late. */
export function stepOffset(i: number, bpm: number, swing: number): number {
  const d = stepSeconds(bpm);
  return i * d + (i % 2 === 1 ? (swing / 100) * d * 0.5 : 0);
}

export function midiOf(s: Pick<Step, "note" | "octave">): number {
  return 36 + s.note + 12 * s.octave; // 0 = C2
}

export function freqOf(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Filter cutoff 0–100 → Hz (about 60 Hz – 10 kHz, exponential like the knob). */
export function cutoffHz(cutoff: number): number {
  return 60 * 2 ** ((cutoff / 100) * 7.4);
}
/** Resonance 0–100 → the filter's Q. */
export function resonanceQ(resonance: number): number {
  return 0.7 + (resonance / 100) * 22;
}
/** Env mod 0–100 → how many octaves the filter sweeps up on a note. */
export function envOctaves(envMod: number): number {
  return (envMod / 100) * 4;
}
/** Decay 0–100 → seconds the filter takes to fall back. */
export function decaySeconds(decay: number): number {
  return 0.06 + (decay / 100) * 1.2;
}

/** The pitch each step sounds (a tie keeps the one before; null = silent). */
export function soundingNotes(steps: Step[], length: number): (number | null)[] {
  let last: number | null = null;
  return steps.slice(0, length).map((s) => {
    if (s.gate === "rest") return (last = null);
    if (s.gate === "note") last = midiOf(s);
    return last;
  });
}

// ── Validation (patterns arrive from forms and pasted text) ──

const clampInt = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

function parseStep(raw: unknown): Step | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  const note = clampInt(s.note, 0, 12);
  const octave = clampInt(s.octave, -1, 1);
  if (note === null || octave === null) return null;
  if (s.gate !== "note" && s.gate !== "tie" && s.gate !== "rest") return null;
  return { note, octave: octave as Octave, accent: s.accent === true, slide: s.slide === true, gate: s.gate };
}

/** 1–16 valid steps (padded with rests to 16), or null. */
export function parseSteps(raw: unknown): Step[] | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > STEPS) return null;
  const steps = raw.map(parseStep);
  if (steps.some((s) => s === null)) return null;
  return [...(steps as Step[]), ...Array.from({ length: STEPS - steps.length }, () => ({ ...REST }))];
}

/** A whole pattern from untrusted input, or null. */
export function parsePattern(raw: unknown): Pattern | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const steps = parseSteps(p.steps);
  const bpm = clampInt(p.bpm, MIN_BPM, MAX_BPM);
  const length = clampInt(p.length, 1, STEPS);
  const root = clampInt(p.root, 0, 11);
  if (!steps || bpm === null || length === null || root === null) return null;
  if (!WAVES.includes(p.wave as Wave) || !SCALE_NAMES.includes(p.scale as ScaleName)) return null;
  const knobs = {} as Record<Knob, number>;
  for (const k of KNOBS) {
    const v = clampInt(p[k], 0, 100);
    if (v === null) return null;
    knobs[k] = v;
  }
  return { bpm, steps, length, root, wave: p.wave as Wave, scale: p.scale as ScaleName, ...knobs };
}

/** Text to copy and share; textToPattern reads it back. */
export function patternToText(p: Pattern): string {
  return JSON.stringify({ acid: 1, ...p, steps: p.steps.slice(0, p.length) });
}

export function textToPattern(text: string): Pattern | null {
  try {
    return parsePattern(JSON.parse(text.trim()));
  } catch {
    return null;
  }
}
