/**
 * Which Home tiles show on this device, and in what order (/settings → Home tiles).
 * A cookie: kinds in order, comma-separated, hidden ones prefixed "-" ("budget,diary,-beer").
 */
export const HOME_TILES_COOKIE = "home-tiles";

export type HomeTile<K extends string = string> = { kind: K; on: boolean };

/** Saved kinds that still exist, in saved order; kinds the cookie doesn't know yet go last, on. */
export function parseHomeTiles<K extends string>(value: string | undefined, kinds: readonly K[]): HomeTile<K>[] {
  const out: HomeTile<K>[] = [];
  const seen = new Set<string>();
  for (const part of (value ?? "").split(",")) {
    const on = !part.startsWith("-");
    const kind = (on ? part : part.slice(1)) as K;
    if (!kinds.includes(kind) || seen.has(kind)) continue;
    seen.add(kind);
    out.push({ kind, on });
  }
  for (const kind of kinds) if (!seen.has(kind)) out.push({ kind, on: true });
  return out;
}

export function serializeHomeTiles(tiles: readonly HomeTile[]): string {
  return tiles.map((t) => (t.on ? t.kind : `-${t.kind}`)).join(",");
}

/** Browser only: remember the choice for a year. */
export function saveHomeTiles(tiles: readonly HomeTile[]) {
  document.cookie = `${HOME_TILES_COOKIE}=${serializeHomeTiles(tiles)}; path=/; max-age=31536000; samesite=lax`;
}
