import { describe, expect, it } from "vitest";
import { BREEDS } from "./breeds";
import { TRAITS } from "./traits";
import { leaders, matches, nextQuestion, QUESTIONS, type Answers } from "./identify";

describe("traits", () => {
  it("tags every breed on every question with known values", () => {
    for (const b of BREEDS) {
      const t = TRAITS[b.slug];
      expect(t, b.slug).toBeDefined();
      for (const q of QUESTIONS) {
        const allowed = q.options.map(([v]) => v as string);
        const values = t[q.trait] as string[];
        expect(values.length, `${b.slug}.${q.trait}`).toBeGreaterThan(0);
        for (const v of values) expect(allowed, `${b.slug}.${q.trait}`).toContain(v);
      }
    }
    expect(Object.keys(TRAITS).sort()).toEqual(BREEDS.map((b) => b.slug).sort());
  });
});

describe("identify", () => {
  // Answers taken from a breed's own tags (its first value per trait) must lead back to it.
  const answersFor = (slug: string): Answers =>
    Object.fromEntries(QUESTIONS.map((q) => [q.trait, (TRAITS[slug][q.trait] as string[])[0]]));

  it("finds each breed among the leaders when every answer is right", () => {
    for (const b of BREEDS) expect(leaders(answersFor(b.slug)).map((m) => m.breed.slug), b.slug).toContain(b.slug);
  });

  it("keeps the right breed near the top after one wrong answer", () => {
    const answers = { ...answersFor("valais-blacknose"), size: "small" };
    const rank = matches(answers).findIndex((m) => m.breed.slug === "valais-blacknose");
    expect(rank).toBeLessThan(10);
  });

  it("asks each question at most once and stops when nothing splits the leaders", () => {
    const answers: Answers = {};
    const asked = new Set<string>();
    for (let q = nextQuestion(answers); q; q = nextQuestion(answers)) {
      expect(asked.has(q.trait)).toBe(false);
      asked.add(q.trait);
      answers[q.trait] = null; // "Not sure" every time
    }
    expect(asked.size).toBeLessThanOrEqual(QUESTIONS.length);
  });

  it("starts by narrowing all breeds", () => {
    expect(leaders({})).toHaveLength(BREEDS.length);
    expect(nextQuestion({})).not.toBeNull();
  });
});
