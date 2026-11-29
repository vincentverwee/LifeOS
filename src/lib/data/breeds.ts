import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { dayKey } from "@/lib/format";
import { BREEDS, BREEDS_BY_SLUG } from "@/lib/breeds/breeds";
import { knownCount, quizQueue, type QuizCard } from "@/lib/breeds/quiz";

export type SightingRow = {
  id: string;
  breed: string;
  seenOn: string;
  place: string | null;
  note: string | null;
  photoId: string | null;
};

const SELECT = { id: true, breed: true, seenOn: true, place: true, note: true, photo: { select: { id: true } } } as const;

const toRow = ({ photo, ...r }: Omit<SightingRow, "seenOn" | "photoId"> & { seenOn: Date; photo: { id: string } | null }): SightingRow => ({
  ...r,
  seenOn: dayKey(r.seenOn),
  photoId: photo?.id ?? null,
});

// Sightings of a slug no longer in the guide are left out, so "N of 86 spotted" never counts them.
const known = (r: { breed: string }) => BREEDS_BY_SLUG.has(r.breed);

/** Each spotted breed's slug → its newest sighting day. */
export async function getSpotted(): Promise<Map<string, string>> {
  const rows = await prisma.breedSighting.groupBy({ by: ["breed"], _max: { seenOn: true } });
  return new Map(rows.filter(known).map((r) => [r.breed, dayKey(r._max.seenOn!)]));
}

/** Each breed you have your own photo of → the photo of its newest sighting with one. */
export async function getOwnPhotos(): Promise<Map<string, string>> {
  const rows = await prisma.breedSighting.findMany({
    where: { photo: { isNot: null } },
    orderBy: [{ seenOn: "desc" }, { createdAt: "desc" }],
    distinct: ["breed"],
    select: { breed: true, photo: { select: { id: true } } },
  });
  return new Map(rows.filter(known).map((r) => [r.breed, r.photo!.id]));
}

export async function getBreedSightings(slug: string): Promise<SightingRow[]> {
  const rows = await prisma.breedSighting.findMany({ where: { breed: slug }, orderBy: [{ seenOn: "desc" }, { createdAt: "desc" }], select: SELECT });
  return rows.map(toRow);
}

/** For the Home tile and mood: how many breeds were spotted, your photos, and the newest sighting. */
export const getBreedsGlance = cache(async () => {
  const [spotted, ownPhotos, latest] = await Promise.all([
    getSpotted(),
    getOwnPhotos(),
    prisma.breedSighting.findFirst({ orderBy: [{ seenOn: "desc" }, { createdAt: "desc" }], select: SELECT }),
  ]);
  return { spotted, ownPhotos, latest: latest && toRow(latest) };
});

// New quiz breeds come in this order: 37 steps through the country-grouped list, so a day's new ones are mixed.
const QUIZ_ORDER = BREEDS.map((_, i) => BREEDS[(i * 37) % BREEDS.length].slug);

/** Today's quiz queue and how many breeds you know (box 3+); cached so the tile and /sheep share one read. */
export const getQuiz = cache(async (todayKey: string) => {
  const rows = await prisma.breedQuizCard.findMany({ select: { breed: true, box: true, dueOn: true, firstOn: true } });
  const cards: QuizCard[] = rows.filter(known).map((r) => ({ ...r, dueOn: dayKey(r.dueOn), firstOn: dayKey(r.firstOn) }));
  return { queue: quizQueue(QUIZ_ORDER, cards, todayKey), known: knownCount(cards) };
});

/** The months ("YYYY-MM") of `year` whose calendar sight you've seen. */
export const getSeenMonths = cache(async (year: string): Promise<Set<string>> => {
  const rows = await prisma.sheepSeasonSight.findMany({ where: { month: { startsWith: `${year}-` } }, select: { month: true } });
  return new Set(rows.map((r) => r.month));
});
