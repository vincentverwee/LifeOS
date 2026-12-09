/** The DJ USB as the sorter describes it in `_app/bibliotheek.json`, and matching tracks against it. */

/**
 * One spelling for the same track: lowercase, no accents, "(Original Mix)"/"feat. X" dropped,
 * & / x / and alike, punctuation gone. A remix name stays, so a remix is its own track.
 */
export function matchKey(artist: string, title: string): string {
  // each part on its own, or "A feat. B" would swallow the title
  return `${norm(artist)} ${norm(title)}`.trim();
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[([](original|extended|radio|club)( mix| edit| version)?[)\]]/g, " ")
    .replace(/[([]?\b(feat|ft|featuring)\b\.?[^)\]-]*[)\]]?/g, " ")
    .replace(/&|\+|\bx\b/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** "Techno · Driving · 140 BPM" */
export const usbLine = (u: { genre: string; level: string | null; bpm: number | null }) =>
  [u.genre, u.level, u.bpm && `${Math.round(u.bpm)} BPM`].filter(Boolean).join(" · ");

/** 6.5 → "6:30"; null → null. */
export function formatDuration(min: number | null): string | null {
  if (!min) return null;
  const s = Math.round(min * 60);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export type UsbTrackInput = {
  path: string;
  artist: string;
  title: string;
  genre: string;
  genreOrder: number;
  level: string | null;
  bpm: number | null;
  durationMin: number | null;
  matchKey: string;
};

type Library = {
  genres?: Record<string, { pad?: string; niveaus?: string[] }>;
  tracks?: { pad?: string; naam?: string; artiest?: string; titel?: string; genre?: string; niveau?: string; bpm?: number; duur?: number }[];
};

/** "02 House" → "House", "01 Feest & Populair/Feest" → "Feest", "2 Driving" → "Driving". */
const dropNumber = (s: string) => s.replace(/^\s*\d+[a-z]?\s+/i, "").trim();

/** bibliotheek.json → rows. Empty tags fall back to the file name ("Artist - Title"); a track without any name is skipped. */
export function parseLibrary(json: unknown): UsbTrackInput[] {
  const lib = json as Library;
  if (!lib || typeof lib !== "object" || !Array.isArray(lib.tracks)) throw new Error("Not a bibliotheek.json: no tracks list.");
  const codes = Object.keys(lib.genres ?? {});
  const out: UsbTrackInput[] = [];
  for (const t of lib.tracks) {
    if (!t.pad) continue;
    let artist = t.artiest?.trim() ?? "";
    let title = t.titel?.trim() ?? "";
    if (!title) {
      const name = (t.naam ?? t.pad.split("/").pop()!.replace(/\.[^.]+$/, "")).trim();
      const cut = name.indexOf(" - ");
      [artist, title] = cut > 0 && !artist ? [name.slice(0, cut).trim(), name.slice(cut + 3).trim()] : [artist, name];
    }
    if (!title) continue;
    const code = t.genre ?? "";
    const genre = lib.genres?.[code];
    const folder = genre?.pad?.split("/").pop() ?? code;
    const levelName = genre?.niveaus?.[Number(t.niveau) - 1];
    out.push({
      path: t.pad,
      artist,
      title,
      genre: dropNumber(folder) || "Other",
      genreOrder: codes.includes(code) ? codes.indexOf(code) : codes.length,
      level: levelName ? dropNumber(levelName) : null,
      bpm: typeof t.bpm === "number" && t.bpm >= 40 && t.bpm <= 250 ? t.bpm : null,
      durationMin: typeof t.duur === "number" && t.duur > 0 ? t.duur : null,
      matchKey: matchKey(artist, title),
    });
  }
  return out;
}
