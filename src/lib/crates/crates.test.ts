import { describe, expect, it } from "vitest";
import {
  REST,
  defaultPattern,
  inScale,
  mutate,
  parsePattern,
  patternToText,
  randomSteps,
  snapToScale,
  soundingNotes,
  stepOffset,
  textToPattern,
  type Step,
} from "./acid";
import { bpmFits, camelotNeighbours, keysMix, mixSuggestions, normalizeKey, transitionWarning } from "./mix";
import { scoreNotes, scoreSound, soundTarget, bucketOf, trainingStreak, unlockedLevel, type Round } from "./training";

const n = (note: number, extra: Partial<Step> = {}): Step => ({ note, octave: 0, accent: false, slide: false, gate: "note", ...extra });

describe("scale lock", () => {
  it("knows A minor and snaps outsiders to the nearest note, down on a tie", () => {
    expect(inScale(9, 9, "minor")).toBe(true); // A
    expect(inScale(1, 9, "minor")).toBe(false); // C#
    expect(snapToScale(1, 9, "minor")).toBe(0); // C# → C (C and D both 1 away: down)
    expect(snapToScale(6, 9, "chromatic")).toBe(6);
  });

  it("random lines stay in scale and keep the length", () => {
    for (let seed = 1; seed < 50; seed++) {
      const steps = randomSteps(seed, { length: 8, root: 4, scale: "phrygian" });
      expect(steps).toHaveLength(16);
      expect(steps.slice(8).every((s) => s.gate === "rest")).toBe(true);
      expect(steps.filter((s) => s.gate === "note").every((s) => inScale(s.note, 4, "phrygian"))).toBe(true);
      expect(steps[0].gate).not.toBe("tie");
    }
  });
});

describe("mutate", () => {
  it("changes at most `amount` steps inside the loop, stays in scale, keeps knobs", () => {
    const base = { ...defaultPattern(), length: 12 };
    for (let seed = 1; seed < 100; seed++) {
      const amount = ((seed % 3) + 1) as 1 | 2 | 3;
      const { pattern, changed } = mutate(base, amount, seed);
      expect(changed.length).toBeLessThanOrEqual(amount);
      expect(changed.every((i) => i < 12)).toBe(true);
      const diff = pattern.steps.flatMap((s, i) => (JSON.stringify(s) === JSON.stringify(base.steps[i]) ? [] : [i]));
      expect(diff.every((i) => changed.includes(i))).toBe(true);
      expect(pattern.steps.filter((s) => s.gate === "note").every((s) => inScale(s.note, base.root, base.scale))).toBe(true);
      expect(pattern.cutoff).toBe(base.cutoff);
      expect(pattern.length).toBe(12);
    }
  });
});

describe("timing and parsing", () => {
  it("swings only the off-beat 16ths", () => {
    expect(stepOffset(2, 120, 50)).toBeCloseTo(0.25);
    expect(stepOffset(1, 120, 0)).toBeCloseTo(0.125);
    expect(stepOffset(1, 120, 100)).toBeCloseTo(0.1875);
  });

  it("ties hold the previous note, rests are silent", () => {
    expect(soundingNotes([n(0), { ...REST, gate: "tie" }, REST], 3)).toEqual([36, 36, null]);
  });

  it("round-trips text and refuses bad input", () => {
    const p = defaultPattern();
    expect(textToPattern(patternToText(p))).toEqual(p);
    expect(textToPattern("nope")).toBeNull();
    expect(parsePattern({ ...p, bpm: 500 })).toBeNull();
    expect(parsePattern({ ...p, steps: [{ note: 13, octave: 0, gate: "note" }] })).toBeNull();
    expect(parsePattern({ ...p, scale: "ionian" })).toBeNull();
  });
});

describe("scoring", () => {
  it("level 1 scores pitch only, octave included", () => {
    const target = [n(9), n(0), n(3), n(9)];
    const answer = [n(9), n(0, { octave: 1 }), n(3, { accent: true }), n(7)];
    expect(scoreNotes(target, answer, 1)).toMatchObject({ correct: 2, total: 4 });
  });

  it("correct rests can't pad the score", () => {
    // 8 steps: 2 notes, 6 rests. Every rest right, every note wrong.
    const target = [n(9), REST, REST, REST, n(0), REST, REST, REST];
    const answer = [n(7), REST, REST, REST, n(2), REST, REST, REST];
    const level2 = scoreNotes(target, answer, 2);
    expect(level2).toMatchObject({ correct: 8, total: 10 }); // 8 gates + 2 pitches
    const level3 = scoreNotes(target, answer.map((s) => ({ ...s, accent: true, slide: true })), 3);
    // Rests' accent/slide aren't scored: 8 gates + 2 × (pitch, accent, slide) = 14.
    expect(level3.total).toBe(14);
    expect(level3.correct).toBe(8);
  });

  it("a note answered with a rest loses gate and pitch; ties have no pitch", () => {
    const target = [n(9), { ...REST, gate: "tie" as const }];
    const answer = [REST, { ...REST, gate: "tie" as const, note: 5 }];
    expect(scoreNotes([...target, ...Array(6).fill(REST)], [...answer, ...Array(6).fill(REST)], 2)).toMatchObject({ correct: 7, total: 9 });
  });

  it("sound buckets never sit on an edge and score per knob", () => {
    for (let seed = 1; seed < 200; seed++) {
      for (const v of Object.values(soundTarget(2, seed))) {
        expect(Math.abs(v! - 33.5)).toBeGreaterThan(7);
        expect(Math.abs(v! - 66.5)).toBeGreaterThan(7);
      }
    }
    expect(scoreSound({ cutoff: 20, resonance: 80 }, { cutoff: "low", resonance: "mid" }, 1)).toEqual({ correct: 1, total: 2 });
    expect(bucketOf(34)).toBe("mid");
  });
});

describe("progress", () => {
  const r = (level: number, pct: number, mode: Round["mode"] = "notes"): Round => ({ mode, level, correct: pct, total: 100, playedOn: "2026-12-01" });

  it("opens the next level after 3 of the last 5 at ≥ 80 %", () => {
    expect(unlockedLevel([], "notes")).toBe(1);
    expect(unlockedLevel([r(1, 90), r(1, 80), r(1, 50)], "notes")).toBe(1);
    expect(unlockedLevel([r(1, 90), r(1, 80), r(1, 50), r(1, 85)], "notes")).toBe(2);
    // Older passes outside the last 5 don't count.
    expect(unlockedLevel([r(1, 10), r(1, 10), r(1, 10), r(1, 90), r(1, 90), r(1, 90)], "notes")).toBe(1);
    // Sound rounds don't open notes levels, and sound tops out at 2.
    expect(unlockedLevel([r(1, 90, "sound"), r(1, 90, "sound"), r(1, 90, "sound")], "notes")).toBe(1);
    expect(unlockedLevel([1, 2].flatMap((l) => [r(l, 90, "sound"), r(l, 90, "sound"), r(l, 90, "sound")]), "sound")).toBe(2);
  });

  it("counts days in a row, from yesterday while today is empty", () => {
    expect(trainingStreak(["2026-12-09", "2026-12-08", "2026-12-06"], "2026-12-09")).toBe(2);
    expect(trainingStreak(["2026-12-08", "2026-12-07"], "2026-12-09")).toBe(2);
    expect(trainingStreak(["2026-12-07"], "2026-12-09")).toBe(0);
    expect(trainingStreak(["2026-03-01", "2026-02-28"], "2026-03-01")).toBe(2);
  });
});

describe("mixing", () => {
  it("knows Camelot neighbours, wrapping 12 → 1", () => {
    expect(camelotNeighbours("12A")).toEqual(["12A", "11A", "1A", "12B"]);
    expect(keysMix("8a", "9A")).toBe(true);
    expect(keysMix("8A", "10A")).toBe(false);
    expect(normalizeKey(" 8b ")).toBe("8B");
    expect(normalizeKey("13A")).toBeNull();
  });

  it("fits BPM within 6 % and at half/double time", () => {
    expect(bpmFits(128, 132)).toBe(true);
    expect(bpmFits(128, 140)).toBe(false);
    expect(bpmFits(70, 140)).toBe(true);
  });

  it("suggests fitting tracks, best first, never a clash", () => {
    const t = { id: "t", bpm: 128, musicalKey: "8A" };
    const others = [
      { id: "both", bpm: 126, musicalKey: "9A" },
      { id: "key", bpm: null, musicalKey: "8B" },
      { id: "clash", bpm: 127, musicalKey: "3A" },
      { id: "none", bpm: null, musicalKey: null },
    ];
    expect(mixSuggestions(t, others).map((o) => o.id)).toEqual(["both", "key"]);
    expect(transitionWarning(t, { id: "x", bpm: 140, musicalKey: "3B" })).toContain("BPM jump");
    expect(transitionWarning(t, others[0])).toBeNull();
  });
});

describe("lessons", () => {
  it("every preset parses as a valid pattern of 16 steps", async () => {
    const { ACID_LESSONS, line } = await import("./acidLessons");
    for (const l of ACID_LESSONS) expect(parsePattern(l.preset)).toEqual(l.preset);
    expect(line("A'!/ - ~")[0]).toEqual({ note: 9, octave: 1, accent: true, slide: true, gate: "note" });
    expect(() => line("H")).toThrow();
  });
});
