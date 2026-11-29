import { describe, expect, it } from "vitest";
import { afterAnswer, knownCount, NEW_PER_DAY, optionsFor, quizQueue, type QuizCard } from "./quiz";

describe("quiz options", () => {
  it("gives four different breeds including the right one, the same each time for one seed", () => {
    const opts = optionsFor("texel", 3);
    expect(opts).toHaveLength(4);
    expect(new Set(opts).size).toBe(4);
    expect(opts).toContain("texel");
    expect(optionsFor("texel", 3)).toEqual(opts);
  });

  it("picks look-alikes, not wild sheep, for a white meat breed", () => {
    expect(optionsFor("texel", 1)).not.toContain("argali");
  });
});

const card = (breed: string, box: number, dueOn: string, firstOn = "2026-11-01"): QuizCard => ({ breed, box, dueOn, firstOn });

describe("breed quiz", () => {
  it("moves up a box on a right answer and back to box 0 (today) on a wrong one", () => {
    expect(afterAnswer(0, true, "2026-11-29")).toEqual({ box: 1, dueOn: "2026-11-30" });
    expect(afterAnswer(2, true, "2026-11-29")).toEqual({ box: 3, dueOn: "2026-12-06" });
    expect(afterAnswer(5, true, "2026-11-29")).toEqual({ box: 5, dueOn: "2026-12-29" });
    expect(afterAnswer(4, false, "2026-11-29")).toEqual({ box: 0, dueOn: "2026-11-29" });
  });

  it("asks due breeds first (longest waiting first), then a few new ones", () => {
    const slugs = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
    const cards = [card("b", 1, "2026-11-29"), card("a", 2, "2026-11-20"), card("c", 3, "2026-12-10")];
    const q = quizQueue(slugs, cards, "2026-11-29");
    expect(q.slice(0, 2)).toEqual(["a", "b"]);
    expect(q).not.toContain("c");
    expect(q.slice(2)).toEqual(["d", "e", "f", "g", "h"].slice(0, NEW_PER_DAY));
  });

  it("counts new breeds already started today against the daily allowance", () => {
    const slugs = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const cards = [card("a", 1, "2026-11-30", "2026-11-29"), card("b", 1, "2026-11-30", "2026-11-29")];
    expect(quizQueue(slugs, cards, "2026-11-29")).toHaveLength(NEW_PER_DAY - 2);
  });

  it("calls box 3 and up known", () => {
    expect(knownCount([card("a", 3, "x"), card("b", 2, "x"), card("c", 5, "x")])).toBe(2);
  });
});
