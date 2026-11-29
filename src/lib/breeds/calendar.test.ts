import { describe, expect, it } from "vitest";
import { comingUp, seasonOf, SHEEP_YEAR } from "./calendar";
import { SHEEP_WORDS, wordOfDay } from "./words";

describe("sheep words", () => {
  it("has unique words with short meanings", () => {
    expect(new Set(SHEEP_WORDS.map((w) => w.word)).size).toBe(SHEEP_WORDS.length);
    for (const w of SHEEP_WORDS) expect(w.means.length, w.word).toBeLessThanOrEqual(60);
  });

  it("shows every word once per cycle", () => {
    const start = Date.parse("2026-11-29T00:00:00Z");
    const words = SHEEP_WORDS.map((_, i) => wordOfDay(new Date(start + i * 86_400_000).toISOString().slice(0, 10)).word);
    expect(new Set(words).size).toBe(SHEEP_WORDS.length);
  });
});

describe("sheep calendar", () => {
  it("has twelve filled months, January first, with short tile lines", () => {
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    expect(SHEEP_YEAR.map((m) => m.month)).toEqual(months);
    for (const m of SHEEP_YEAR) {
      for (const v of Object.values(m)) expect(v.trim(), m.month).not.toBe("");
      expect(m.short.length, m.short).toBeLessThanOrEqual(40);
    }
  });

  it("picks the month from the day key", () => {
    expect(seasonOf("2026-10-15").title).toBe("Tupping");
    expect(seasonOf("2026-01-01").month).toBe("January");
    expect(seasonOf("2026-12-31").month).toBe("December");
  });

  it("lists the other eleven months from next month, wrapping round", () => {
    const next = comingUp("2026-11-29").map((m) => m.month);
    expect(next).toHaveLength(11);
    expect(next.slice(0, 2)).toEqual(["December", "January"]);
    expect(next.at(-1)).toBe("October");
  });
});
