import { describe, expect, it } from "vitest";
import type { BeerVisit } from "@/lib/beer/stats";
import { defaultHeadline, monthsOf, pintsByPub, pubMonths, statsLine } from "./exportMap";

function visit(date: string, pubId: string | null, counted: number | null, amount = 6): BeerVisit {
  return { id: `${date}${pubId}`, date, amount, counted, pintPrice: 6, pubId, pubName: pubId, note: null };
}

const rows = pubMonths([
  visit("2026-11-02", "a", 2),
  visit("2026-11-20", "a", 1),
  visit("2026-12-01", "a", 4),
  visit("2026-12-05", "b", 1, 0), // a free one counts
  visit("2026-12-06", "c", null, 1), // too cheap: food
  visit("2026-12-07", null, 3), // no pub
]);

describe("beer map export", () => {
  it("adds up pints per pub, for all time or one month", () => {
    expect([...pintsByPub(rows, null)]).toEqual([["a", 7], ["b", 1]]);
    expect([...pintsByPub(rows, "2026-11")]).toEqual([["a", 3]]);
    expect(monthsOf(rows)).toEqual(["2026-12", "2026-11"]);
  });

  it("names the picture after its period", () => {
    expect(defaultHeadline(["2026-12", "2026-11"], null)).toBe("Pints 2026");
    expect(defaultHeadline(["2027-01", "2026-11"], null)).toBe("Pints 2026–2027");
    expect(defaultHeadline(["2026-12"], "2026-12")).toBe("Pints · December 2026");
    expect(defaultHeadline([], null)).toBe("Pints");
  });

  it("counts only the pubs it's given", () => {
    const pints = pintsByPub(rows, null);
    expect(statsLine(["a", "b"], pints)).toBe("2 pubs · 8 pints");
    expect(statsLine(["b"], pints)).toBe("1 pub · 1 pint");
  });
});
