"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseDateKey } from "@/lib/format";
import { getTodayKey } from "@/lib/today";
import { readPhoto } from "@/lib/images/upload";
import { BREEDS_BY_SLUG, MAX_NOTE_LENGTH, MAX_PLACE_LENGTH } from "@/lib/breeds/breeds";

export type SightingFormState = { ok: true; at: number } | { ok: false; error: string } | null;

function revalidate() {
  revalidatePath("/");
  revalidatePath("/breeds", "layout");
}

const optional = (v: FormDataEntryValue | null) => String(v ?? "").trim() || null;

/** The date (not in the future), place, note and optional new photo a sighting form sends. */
async function readFields(formData: FormData) {
  const date = parseDateKey(formData.get("date"));
  if (!date) return { error: "That date isn't valid." };
  if (date > (await getTodayKey())) return { error: "That day hasn't happened yet." };
  const place = optional(formData.get("place"));
  const note = optional(formData.get("note"));
  if (place && place.length > MAX_PLACE_LENGTH) return { error: `Keep the place to ${MAX_PLACE_LENGTH} characters.` };
  if (note && note.length > MAX_NOTE_LENGTH) return { error: `Keep the note to ${MAX_NOTE_LENGTH} characters.` };
  const photo = await readPhoto(formData);
  if (typeof photo === "string") return { error: photo };
  return { seenOn: new Date(`${date}T00:00:00Z`), place, note, photo };
}

export async function addSighting(_prev: SightingFormState, formData: FormData): Promise<SightingFormState> {
  await requireAuth();
  const breed = String(formData.get("breed") ?? "");
  if (!BREEDS_BY_SLUG.has(breed)) return { ok: false, error: "That breed doesn't exist." };
  const fields = await readFields(formData);
  if ("error" in fields) return { ok: false, error: fields.error! };
  const { photo, ...data } = fields;

  await prisma.breedSighting.create({ data: { breed, ...data, ...(photo ? { photo: { create: photo } } : {}) } });
  revalidate();
  return { ok: true, at: Date.now() };
}

/** Rewrites one sighting: date, place, note, and its photo (a new one replaces it; `removePhoto=1` drops it). */
export async function updateSighting(_prev: SightingFormState, formData: FormData): Promise<SightingFormState> {
  await requireAuth();
  const id = String(formData.get("id") ?? "");
  if (!(await prisma.breedSighting.findUnique({ where: { id }, select: { id: true } }))) {
    return { ok: false, error: "That sighting no longer exists." };
  }
  const fields = await readFields(formData);
  if ("error" in fields) return { ok: false, error: fields.error! };
  const { photo, ...data } = fields;
  const dropPhoto = Boolean(photo) || formData.get("removePhoto") === "1";

  // A new photo is a new row (new id), so its URL can be cached forever; the old one goes.
  await prisma.$transaction([
    prisma.breedSighting.update({ where: { id }, data }),
    ...(dropPhoto ? [prisma.sightingPhoto.deleteMany({ where: { sightingId: id } })] : []),
    ...(photo ? [prisma.sightingPhoto.create({ data: { sightingId: id, ...photo } })] : []),
  ]);
  revalidate();
  return { ok: true, at: Date.now() };
}

export async function deleteSighting(id: string): Promise<void> {
  await requireAuth();
  // deleteMany: a second tap or another device that already deleted it is a no-op. Its photo goes by cascade.
  await prisma.breedSighting.deleteMany({ where: { id: String(id) } });
  revalidate();
}
