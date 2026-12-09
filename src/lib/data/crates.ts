import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { dayKey } from "@/lib/format";
import { dayKeyIn, getTimeZone } from "@/lib/today";
import { defaultPattern, parsePattern, type Pattern } from "@/lib/crates/acid";
import type { Round, TrainingMode } from "@/lib/crates/training";

/** The fields lists, pickers and the mix maths need. */
const TRACK = { id: true, artist: true, title: true, label: true, year: true, bpm: true, musicalKey: true, format: true, energy: true } as const;

export type TrackRow = {
  id: string;
  artist: string;
  title: string;
  label: string | null;
  year: number | null;
  bpm: number | null;
  musicalKey: string | null;
  format: string;
  energy: number | null;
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
    },
  });
}

export async function getWantItems() {
  const rows = await prisma.wantItem.findMany({ orderBy: [{ createdAt: "desc" }] });
  return rows.map((w) => ({
    ...w,
    price: w.price === null ? null : Number(w.price),
    boughtOn: w.boughtOn ? dayKey(w.boughtOn) : null,
  }));
}
export type WantRow = Awaited<ReturnType<typeof getWantItems>>[number];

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
    prisma.wantItem.count({ where: { boughtOn: null } }),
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
