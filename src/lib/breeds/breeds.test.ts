import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BREEDS, breedOfDay, breedPhoto, orderBreeds, USE_LABELS } from "./breeds";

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

  it("orders spotted breeds first, newest sighting first, then the rest A–Z", () => {
    const seen = new Map([
      ["texel", "2026-10-01"],
      ["suffolk", "2026-11-20"],
    ]);
    const order = orderBreeds(BREEDS, seen).map((b) => b.slug);
    expect(order.slice(0, 2)).toEqual(["suffolk", "texel"]);
    const rest = orderBreeds(BREEDS, seen).slice(2).map((b) => b.name);
    expect(rest).toEqual([...rest].sort((a, b) => a.localeCompare(b)));
    expect(order).toHaveLength(BREEDS.length);
  });

  it("picks one breed per day, a different one the next day", () => {
    expect(breedOfDay("2026-11-29")).toBe(breedOfDay("2026-11-29"));
    expect(breedOfDay("2026-11-30")).not.toBe(breedOfDay("2026-11-29"));
    expect(BREEDS).toContain(breedOfDay("1969-07-20"));
  });

  it("shows every breed once per cycle, and not two from the same country in a row", () => {
    const start = Date.parse("2026-11-29T00:00:00Z");
    const days = BREEDS.map((_, i) => breedOfDay(new Date(start + i * 86_400_000).toISOString().slice(0, 10)));
    expect(new Set(days.map((b) => b.slug)).size).toBe(BREEDS.length);
    const sameRuns = days.filter((b, i) => i > 0 && b.origin === days[i - 1].origin).length;
    expect(sameRuns).toBeLessThan(BREEDS.length / 4);
  });
});
