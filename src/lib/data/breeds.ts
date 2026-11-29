import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { dayKey } from "@/lib/format";

export type SightingRow = { id: string; breed: string; seenOn: string; place: string | null; note: string | null };

const SELECT = { id: true, breed: true, seenOn: true, place: true, note: true } as const;

const toRow = (r: { id: string; breed: string; seenOn: Date; place: string | null; note: string | null }): SightingRow => ({
  ...r,
  seenOn: dayKey(r.seenOn),
});

/** Each spotted breed's slug → its newest sighting day. */
export async function getSpotted(): Promise<Map<string, string>> {
  const rows = await prisma.breedSighting.groupBy({ by: ["breed"], _max: { seenOn: true } });
  return new Map(rows.map((r) => [r.breed, dayKey(r._max.seenOn!)]));
}

export async function getBreedSightings(slug: string): Promise<SightingRow[]> {
  const rows = await prisma.breedSighting.findMany({ where: { breed: slug }, orderBy: [{ seenOn: "desc" }, { createdAt: "desc" }], select: SELECT });
  return rows.map(toRow);
}

/** For the Home tile and mood: how many breeds were spotted, and the newest sighting. */
export const getBreedsGlance = cache(async () => {
  const [spotted, latest] = await Promise.all([
    getSpotted(),
    prisma.breedSighting.findFirst({ orderBy: [{ seenOn: "desc" }, { createdAt: "desc" }], select: SELECT }),
  ]);
  return { spotted, latest: latest && toRow(latest) };
});
