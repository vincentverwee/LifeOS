import { describe, expect, it } from "vitest";
import { parseHomeTiles, serializeHomeTiles } from "./homeTiles";

const KINDS = ["budget", "lessons", "beer", "diary"] as const;

describe("parseHomeTiles", () => {
  it("defaults to every kind, in order, on", () => {
    expect(parseHomeTiles(undefined, KINDS)).toEqual(KINDS.map((kind) => ({ kind, on: true })));
  });

  it("keeps the saved order and hidden ones, drops unknown and duplicate kinds, adds new ones last", () => {
    expect(parseHomeTiles("diary,-beer,ghost,diary,budget", KINDS)).toEqual([
      { kind: "diary", on: true },
      { kind: "beer", on: false },
      { kind: "budget", on: true },
      { kind: "lessons", on: true },
    ]);
  });

  it("round-trips", () => {
    const tiles = parseHomeTiles("-lessons,budget,diary,beer", KINDS);
    expect(serializeHomeTiles(tiles)).toBe("-lessons,budget,diary,beer");
  });
});
