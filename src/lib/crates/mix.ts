// Pure: what mixes into what — Camelot keys and BPM.

export type MixTrack = { id: string; bpm: number | null; musicalKey: string | null };

const CAMELOT = /^([1-9]|1[0-2])([AB])$/;

export function parseCamelot(key: string | null | undefined): { n: number; letter: "A" | "B" } | null {
  const m = key ? CAMELOT.exec(key.trim().toUpperCase()) : null;
  return m ? { n: Number(m[1]), letter: m[2] as "A" | "B" } : null;
}

/** "8a", " 12B " → "8A", "12B"; anything else null. */
export function normalizeKey(raw: string): string | null {
  const k = parseCamelot(raw);
  return k ? `${k.n}${k.letter}` : null;
}

/** Keys that mix: the same, one step round the wheel either way, and the relative major/minor. */
export function camelotNeighbours(key: string): string[] {
  const k = parseCamelot(key);
  if (!k) return [];
  const wrap = (n: number) => ((n + 11) % 12) + 1;
  return [`${k.n}${k.letter}`, `${wrap(k.n - 1)}${k.letter}`, `${wrap(k.n + 1)}${k.letter}`, `${k.n}${k.letter === "A" ? "B" : "A"}`];
}

export function keysMix(a: string, b: string): boolean {
  return camelotNeighbours(a).includes(normalizeKey(b) ?? "");
}

/** Within `pct` % of each other, also at half or double time. */
export function bpmFits(a: number, b: number, pct = 6): boolean {
  return [1, 2, 0.5].some((r) => Math.abs(a / (b * r) - 1) <= pct / 100);
}

/** Tracks that go well after `track`: both key and BPM fit first, then one of them. */
export function mixSuggestions<T extends MixTrack>(track: MixTrack, others: T[], limit = 8): T[] {
  const scored = others
    .filter((o) => o.id !== track.id)
    .map((o) => {
      const key = track.musicalKey && o.musicalKey ? keysMix(track.musicalKey, o.musicalKey) : null;
      const bpm = track.bpm && o.bpm ? bpmFits(track.bpm, o.bpm) : null;
      return { o, key, bpm, score: Number(key === true) + Number(bpm === true) };
    })
    // Something known must fit, and nothing known may clash.
    .filter((s) => s.score > 0 && s.key !== false && s.bpm !== false);
  const gap = (o: MixTrack) => (track.bpm && o.bpm ? Math.abs(track.bpm - o.bpm) : 999);
  return scored.sort((a, b) => b.score - a.score || gap(a.o) - gap(b.o)).slice(0, limit).map((s) => s.o);
}

/** A soft warning between two tracks next to each other in a set. */
export function transitionWarning(a: MixTrack, b: MixTrack): string | null {
  const parts: string[] = [];
  if (a.bpm && b.bpm && !bpmFits(a.bpm, b.bpm)) parts.push(`BPM jump ${Math.round(a.bpm)} → ${Math.round(b.bpm)}`);
  if (a.musicalKey && b.musicalKey && !keysMix(a.musicalKey, b.musicalKey)) parts.push(`key clash ${a.musicalKey} → ${b.musicalKey}`);
  return parts.length ? parts.join(" · ") : null;
}
