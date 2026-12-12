import "server-only";
import { parseDiscogs, parseRelease, type DiscogsHit, type DiscogsRelease } from "@/lib/crates/discogs";

/**
 * Discogs allows 60 requests a minute (moving window). When a reply says ≤ 5 are left, or a
 * 429 comes back, this instance asks nothing more for a minute; callers just get nothing.
 * shortcut: per server instance, not shared; fine for one person typing, add a shared counter if more users ever search.
 */
let pausedUntil = 0;

async function discogs(path: string, params: Record<string, string> = {}): Promise<unknown | null> {
  const token = process.env.DISCOGS_TOKEN;
  if (!token || Date.now() < pausedUntil) return null;
  const url = new URL(`https://api.discogs.com${path}`);
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Discogs token=${token}`, "User-Agent": "LifeOSCrates/1.0" },
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 86_400 },
    });
    const left = Number(res.headers.get("X-Discogs-Ratelimit-Remaining") ?? Infinity);
    if (res.status === 429 || left <= 5) pausedUntil = Date.now() + 60_000;
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Releases with this artist and a track (track form) or record title (vinyl form). */
export async function searchReleases(q: { artist: string; track?: string; release?: string }): Promise<DiscogsHit[]> {
  const hits = parseDiscogs(
    await discogs("/database/search", { type: "release", per_page: "6", artist: q.artist, track: q.track ?? "", release_title: q.release ?? "" }),
  );
  // `artist` is the release's artist, so a track on a "Various" compilation only turns up in a free-text search.
  if (hits.length || !q.track) return hits;
  return parseDiscogs(await discogs("/database/search", { type: "release", per_page: "6", q: `${q.artist} ${q.track}`.trim() }));
}

export async function getRelease(id: number): Promise<DiscogsRelease | null> {
  return Number.isInteger(id) && id > 0 ? parseRelease(await discogs(`/releases/${id}`)) : null;
}
