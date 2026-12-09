/** One release from Discogs' database search, as the track form uses it. */
export type DiscogsHit = {
  id: number;
  artist: string;
  release: string;
  label: string | null;
  catalogNo: string | null;
  year: number | null;
  genre: string | null;
  thumb: string | null;
  link: string;
};

type Result = {
  id?: number;
  title?: string;
  label?: string[];
  catno?: string;
  year?: string | number;
  style?: string[];
  genre?: string[];
  thumb?: string;
  uri?: string;
};

/** `/database/search` JSON → hits. Discogs titles are "Artist - Release"; "Artist (2)" loses its number. */
export function parseDiscogs(json: unknown): DiscogsHit[] {
  const results = (json as { results?: Result[] })?.results;
  if (!Array.isArray(results)) return [];
  return results.flatMap((r) => {
    if (typeof r.id !== "number" || !r.title) return [];
    const cut = r.title.indexOf(" - ");
    const year = Number(r.year);
    return [
      {
        id: r.id,
        artist: (cut > 0 ? r.title.slice(0, cut) : "").replace(/\s*\(\d+\)$/, "").replace(/\*$/, "").trim(),
        release: (cut > 0 ? r.title.slice(cut + 3) : r.title).trim(),
        label: r.label?.[0]?.replace(/\s*\(\d+\)$/, "").slice(0, 120) || null,
        catalogNo: r.catno && r.catno !== "none" ? r.catno.slice(0, 40) : null,
        year: Number.isInteger(year) && year >= 1900 && year <= 2100 ? year : null,
        genre: (r.style?.[0] ?? r.genre?.[0])?.slice(0, 40) ?? null,
        thumb: r.thumb?.startsWith("https://") && !r.thumb.includes("spacer.gif") ? r.thumb : null,
        link: `https://www.discogs.com${r.uri?.startsWith("/") ? r.uri : `/release/${r.id}`}`,
      },
    ];
  });
}

export type Side = { position: string; title: string; duration: string | null; artist: string | null };
export type DiscogsRelease = Omit<DiscogsHit, "id" | "thumb"> & { cover: string | null; tracklist: Side[] };

const MAX_SIDES = 60;

/** `/releases/{id}` JSON → the vinyl's fields and its sides (headings and index tracks skipped). */
export function parseRelease(json: unknown): DiscogsRelease | null {
  const r = json as {
    id?: number;
    title?: string;
    artists?: { name?: string }[];
    labels?: { name?: string; catno?: string }[];
    year?: number;
    styles?: string[];
    genres?: string[];
    images?: { type?: string; uri?: string }[];
    uri?: string;
    tracklist?: { position?: string; title?: string; duration?: string; type_?: string; artists?: { name?: string }[] }[];
  };
  if (!r || typeof r.id !== "number" || !r.title) return null;
  const clean = (name?: string) => name?.replace(/\s*\(\d+\)$/, "").replace(/\*$/, "").trim() || null;
  const names = (a?: { name?: string }[]) => a?.map((x) => clean(x.name)).filter(Boolean).join(", ") || null;
  const cover = r.images?.find((i) => i.type === "primary")?.uri ?? r.images?.[0]?.uri;
  return {
    artist: names(r.artists) ?? "",
    release: r.title.trim(),
    label: clean(r.labels?.[0]?.name)?.slice(0, 120) ?? null,
    catalogNo: r.labels?.[0]?.catno && r.labels[0].catno !== "none" ? r.labels[0].catno.slice(0, 40) : null,
    year: Number.isInteger(r.year) && r.year! >= 1900 && r.year! <= 2100 ? r.year! : null,
    genre: (r.styles?.[0] ?? r.genres?.[0])?.slice(0, 40) ?? null,
    cover: cover?.startsWith("https://") ? cover : null,
    link: r.uri?.startsWith("https://") ? r.uri : `https://www.discogs.com/release/${r.id}`,
    tracklist: (r.tracklist ?? [])
      .filter((t) => (t.type_ ?? "track") === "track" && t.title?.trim())
      .slice(0, MAX_SIDES)
      .map((t, i) => ({
        position: (t.position?.trim() || String(i + 1)).slice(0, 10),
        title: t.title!.trim().slice(0, 160),
        duration: t.duration?.trim() || null,
        artist: names(t.artists)?.slice(0, 120) ?? null,
      })),
  };
}

/** A stored `Vinyl.tracklist` back into sides (anything malformed dropped). */
export function readTracklist(json: unknown): Side[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((t) =>
    t && typeof t.position === "string" && typeof t.title === "string"
      ? [{ position: t.position, title: t.title, duration: typeof t.duration === "string" ? t.duration : null, artist: typeof t.artist === "string" ? t.artist : null }]
      : [],
  );
}
