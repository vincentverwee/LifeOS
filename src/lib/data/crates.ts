import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { dayKey } from "@/lib/format";
import { dayKeyIn, getTimeZone } from "@/lib/today";
import { defaultPattern, parsePattern, type Pattern } from "@/lib/crates/acid";
import type { Round, TrainingMode } from "@/lib/crates/training";
import { matchKey } from "@/lib/crates/usb";
import { readTracklist } from "@/lib/crates/discogs";

/** The fields lists, pickers and the mix maths need. */
const TRACK = { id: true, artist: true, title: true, label: true, year: true, bpm: true, musicalKey: true, energy: true, genre: true, side: true } as const;

export type TrackRow = {
  id: string;
  artist: string;
  title: string;
  label: string | null;
  year: number | null;
  bpm: number | null;
  musicalKey: string | null;
  energy: number | null;
  genre: string | null;
  /** Set = a side of one of your vinyls ("A1"). */
  side: string | null;
};

export async function getCrates() {
  const crates = await prisma.crate.findMany({
    orderBy: [{ isArchived: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, description: true, color: true, isArchived: true, _count: { select: { items: true } } },
  });
  return crates.map(({ _count, ...c }) => ({ ...c, tracks: _count.items }));
}

export async function getCrate(id: string) {
  return prisma.crate.findUnique({
    where: { id },
    include: { items: { orderBy: [{ position: "asc" }, { addedAt: "asc" }], include: { track: { select: TRACK } } } },
  });
}

/** Every track, newest first (search, pickers, mix suggestions). */
export async function getTracks(): Promise<TrackRow[]> {
  return prisma.crateTrack.findMany({ orderBy: { createdAt: "desc" }, select: TRACK });
}

export async function getTrack(id: string) {
  return prisma.crateTrack.findUnique({
    where: { id },
    include: {
      crates: { include: { crate: { select: { id: true, name: true, color: true } } } },
      sets: { include: { set: { select: { id: true, name: true, playedOn: true } } } },
      vinyl: { select: { id: true, title: true } },
    },
  });
}

// ── The DJ USB (UsbTrack, see prisma/import-usb.ts) ──

const USB = { id: true, artist: true, title: true, genre: true, level: true, bpm: true, durationMin: true, matchKey: true } as const;
export type UsbRow = { id: string; artist: string; title: string; genre: string; level: string | null; bpm: number | null; durationMin: number | null; matchKey: string };

/** Genres in the sorter's folder order, with how many tracks each. */
export async function getUsbGenres() {
  const rows = await prisma.usbTrack.groupBy({ by: ["genre", "genreOrder"], _count: true, orderBy: { genreOrder: "asc" } });
  return rows.map((r) => ({ genre: r.genre, tracks: r._count }));
}

export async function getUsbTracks(genre: string): Promise<UsbRow[]> {
  // the path is "<genre>/<n level>/<file>", so it sorts by level, then file name
  return prisma.usbTrack.findMany({ where: { genre }, orderBy: { path: "asc" }, select: USB });
}

export async function getUsbTrack(id: string): Promise<UsbRow | null> {
  return prisma.usbTrack.findUnique({ where: { id }, select: USB });
}

/** Up to `take` USB tracks containing every word of `q` in artist or title, exact matches first. */
export async function searchUsb(q: string, key = "", take = 6): Promise<UsbRow[]> {
  const words = q.split(/\s+/).filter((w) => w.length > 0).slice(0, 6);
  if (!words.length) return [];
  const exact = key ? await prisma.usbTrack.findMany({ where: { matchKey: key }, select: USB, take }) : [];
  const rest = await prisma.usbTrack.findMany({
    where: {
      AND: words.map((w) => ({ OR: [{ artist: { contains: w, mode: "insensitive" as const } }, { title: { contains: w, mode: "insensitive" as const } }] })),
      id: { notIn: exact.map((r) => r.id) },
    },
    orderBy: [{ artist: "asc" }, { title: "asc" }],
    select: USB,
    take: take - exact.length,
  });
  return [...exact, ...rest];
}

/** The USB copy of a track, if one has the same artist + title. */
export async function usbMatch(artist: string, title: string): Promise<UsbRow | null> {
  return prisma.usbTrack.findFirst({ where: { matchKey: matchKey(artist, title) }, select: USB });
}

/** matchKey → your track's id, to link USB rows and look-ups to tracks you already have. */
export async function getTrackKeys(): Promise<Map<string, string>> {
  const rows = await prisma.crateTrack.findMany({ select: { id: true, artist: true, title: true } });
  return new Map(rows.map((t) => [matchKey(t.artist, t.title), t.id]));
}

/** Wanted tracks, newest first: digital, not marked "I have it", and no USB file with the same matchKey. */
export async function getWantedTracks(): Promise<TrackRow[]> {
  const rows = await prisma.crateTrack.findMany({ where: { vinylId: null, hasFile: false }, orderBy: { createdAt: "desc" }, select: TRACK });
  const keys = rows.map((t) => matchKey(t.artist, t.title));
  const onUsb = await prisma.usbTrack.findMany({ where: { matchKey: { in: keys } }, distinct: ["matchKey"], select: { matchKey: true } });
  const found = new Set(onUsb.map((u) => u.matchKey));
  return rows.filter((_, i) => !found.has(keys[i]));
}

/** Genre suggestions: the USB folders in order, then any others you typed. */
export async function getGenreNames(): Promise<string[]> {
  const [usb, mine] = await Promise.all([
    getUsbGenres(),
    prisma.crateTrack.findMany({ where: { genre: { not: null } }, distinct: ["genre"], select: { genre: true } }),
  ]);
  return [...new Set([...usb.map((g) => g.genre), ...mine.map((t) => t.genre!).sort()])];
}

/** The collection (`owned`) or the wantlist, newest first. */
export async function getVinyls(owned: boolean) {
  const rows = await prisma.vinyl.findMany({
    where: { owned },
    orderBy: owned ? [{ boughtOn: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }] : [{ createdAt: "desc" }],
    select: { id: true, artist: true, title: true, label: true, year: true, price: true, heardAt: true, cover: true, boughtOn: true, _count: { select: { tracks: true } } },
  });
  return rows.map(({ _count, ...v }) => ({ ...v, price: v.price === null ? null : Number(v.price), boughtOn: v.boughtOn ? dayKey(v.boughtOn) : null, inCrates: _count.tracks }));
}
export type VinylRow = Awaited<ReturnType<typeof getVinyls>>[number];

export async function getVinylCounts() {
  const [owned, wanted] = await Promise.all([prisma.vinyl.count({ where: { owned: true } }), prisma.vinyl.count({ where: { owned: false } })]);
  return { owned, wanted };
}

/** One vinyl with its sides and which of them are already tracks. */
export async function getVinyl(id: string) {
  const v = await prisma.vinyl.findUnique({ where: { id }, include: { tracks: { select: { id: true, side: true } } } });
  return v && { ...v, price: v.price === null ? null : Number(v.price), boughtOn: v.boughtOn ? dayKey(v.boughtOn) : null, tracklist: readTracklist(v.tracklist) };
}

export async function getSets() {
  const sets = await prisma.djSet.findMany({
    orderBy: [{ playedOn: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
    select: { id: true, name: true, playedOn: true, venue: true, _count: { select: { tracks: true } } },
  });
  return sets.map(({ _count, playedOn, ...s }) => ({ ...s, playedOn: playedOn ? dayKey(playedOn) : null, tracks: _count.tracks }));
}

export async function getSet(id: string) {
  const set = await prisma.djSet.findUnique({
    where: { id },
    include: { tracks: { orderBy: { position: "asc" }, include: { track: { select: TRACK } } } },
  });
  return set && { ...set, playedOn: set.playedOn ? dayKey(set.playedOn) : null };
}

export type PatternRow = Pattern & { id: string; name: string; notes: string | null; crateId: string | null; fromLesson: string | null };

function toPattern(row: {
  id: string;
  name: string;
  notes: string | null;
  crateId: string | null;
  fromLesson: string | null;
  steps: unknown;
}): PatternRow {
  // A row that somehow doesn't parse opens as the default rather than crashing the editor.
  const p = parsePattern(row) ?? defaultPattern();
  return { ...p, id: row.id, name: row.name, notes: row.notes, crateId: row.crateId, fromLesson: row.fromLesson };
}

export async function getPatterns() {
  return prisma.acidPattern.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, bpm: true, scale: true, root: true, fromLesson: true, updatedAt: true, crate: { select: { name: true } } },
  });
}

export async function getPattern(id: string): Promise<PatternRow | null> {
  const row = await prisma.acidPattern.findUnique({ where: { id } });
  return row && toPattern(row);
}

/** Lessons with at least one saved pattern. */
export async function getDoneLessons(): Promise<Set<string>> {
  const rows = await prisma.acidPattern.findMany({ where: { fromLesson: { not: null } }, distinct: ["fromLesson"], select: { fromLesson: true } });
  return new Set(rows.map((r) => r.fromLesson!));
}

/** Ear-training rounds, newest first (enough for unlocks, the streak and the last scores). */
export async function getTrainingRounds(limit = 400): Promise<Round[]> {
  const rows = await prisma.acidTrainingRound.findMany({ orderBy: { createdAt: "desc" }, take: limit });
  return rows.map((r) => ({ mode: r.mode as TrainingMode, level: r.level, correct: r.correct, total: r.total, playedOn: dayKey(r.playedOn) }));
}

/** Home tile + mascot mood. */
export const getCratesGlance = cache(async () => {
  const [crates, tracks, newest, wanted, lastPattern, tz] = await Promise.all([
    prisma.crate.count({ where: { isArchived: false } }),
    prisma.crateTrack.count(),
    prisma.crateTrack.findFirst({ orderBy: { createdAt: "desc" }, select: { artist: true, title: true, createdAt: true } }),
    prisma.vinyl.count({ where: { owned: false } }),
    prisma.acidPattern.findFirst({ orderBy: { updatedAt: "desc" }, select: { updatedAt: true } }),
    getTimeZone(),
  ]);
  const latest = [newest?.createdAt, lastPattern?.updatedAt].filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0];
  return {
    crates,
    tracks,
    newest: newest && `${newest.artist} – ${newest.title}`,
    wanted,
    lastAddedOn: latest ? dayKeyIn(tz, latest) : null,
  };
});

/** Which tracks are in which crate (the set builder's crate filter). */
export async function getCrateMembership(): Promise<{ crateId: string; trackId: string }[]> {
  return prisma.crateItem.findMany({ select: { crateId: true, trackId: true } });
}
