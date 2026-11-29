import { describe, expect, it } from "vitest";
import { comingUp, seasonOf, SHEEP_YEAR } from "./calendar";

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
