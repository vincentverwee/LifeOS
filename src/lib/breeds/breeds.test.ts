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

  it("has 2–4 short facts per breed and no placeholder spot fields", () => {
    for (const b of BREEDS) {
      expect(b.facts.length, b.slug).toBeGreaterThanOrEqual(2);
      expect(b.facts.length, b.slug).toBeLessThanOrEqual(4);
      for (const f of b.facts) expect(f.length, `${b.slug}: ${f}`).toBeLessThanOrEqual(160);
      for (const v of Object.values(b.spot)) expect(v, b.slug).not.toMatch(/not described/i);
    }
  });

  it("picks one breed per day, a different one the next day", () => {
    expect(breedOfDay("2026-11-29")).toBe(breedOfDay("2026-11-29"));
    expect(breedOfDay("2026-11-30")).not.toBe(breedOfDay("2026-11-29"));
    expect(BREEDS).toContain(breedOfDay("1969-07-20"));
  });
});
