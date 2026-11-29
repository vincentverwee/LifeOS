import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BREEDS, breedOfDay, breedPhoto, USE_LABELS } from "./breeds";

describe("breeds", () => {
  it("has unique slugs, a known use and a photo on disk for every breed", () => {
    expect(new Set(BREEDS.map((b) => b.slug)).size).toBe(BREEDS.length);
    for (const b of BREEDS) {
      expect(USE_LABELS[b.use]).toBeDefined();
      expect(existsSync(`public${breedPhoto(b.slug)}`), b.slug).toBe(true);
      expect(b.credit.url).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
  });

  it("picks one breed per day, a different one the next day", () => {
    expect(breedOfDay("2026-11-29")).toBe(breedOfDay("2026-11-29"));
    expect(breedOfDay("2026-11-30")).not.toBe(breedOfDay("2026-11-29"));
    expect(BREEDS).toContain(breedOfDay("1969-07-20"));
  });
});
