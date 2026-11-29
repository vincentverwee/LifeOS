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

export async function addSighting(_prev: SightingFormState, formData: FormData): Promise<SightingFormState> {
  await requireAuth();
  const breed = String(formData.get("breed") ?? "");
  if (!BREEDS_BY_SLUG.has(breed)) return { ok: false, error: "That breed doesn't exist." };
  const date = parseDateKey(formData.get("date"));
  if (!date) return { ok: false, error: "That date isn't valid." };
  if (date > (await getTodayKey())) return { ok: false, error: "That day hasn't happened yet." };
  const place = optional(formData.get("place"));
  const note = optional(formData.get("note"));
  if (place && place.length > MAX_PLACE_LENGTH) return { ok: false, error: `Keep the place to ${MAX_PLACE_LENGTH} characters.` };
  if (note && note.length > MAX_NOTE_LENGTH) return { ok: false, error: `Keep the note to ${MAX_NOTE_LENGTH} characters.` };
  const photo = await readPhoto(formData);
  if (typeof photo === "string") return { ok: false, error: photo };

  await prisma.breedSighting.create({
    data: { breed, seenOn: new Date(`${date}T00:00:00Z`), place, note, ...(photo ? { photo: { create: photo } } : {}) },
  });
  revalidate();
  return { ok: true, at: Date.now() };
}

/** Adds, replaces (`photo`) or removes (`remove=1`) one sighting's photo. */
export async function setSightingPhoto(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAuth();
  const id = String(formData.get("id") ?? "");
  if (!(await prisma.breedSighting.findUnique({ where: { id }, select: { id: true } }))) {
    return { ok: false, error: "That sighting no longer exists." };
  }
  const photo = await readPhoto(formData);
  if (typeof photo === "string") return { ok: false, error: photo };
  const remove = formData.get("remove") === "1";
  if (!photo && !remove) return { ok: false, error: "Pick a photo first." };

  // A new photo is a new row (new id), so its URL can be cached forever; the old one goes.
  await prisma.$transaction([
    prisma.sightingPhoto.deleteMany({ where: { sightingId: id } }),
    ...(photo ? [prisma.sightingPhoto.create({ data: { sightingId: id, ...photo } })] : []),
  ]);
  revalidate();
  return { ok: true };
}

export async function deleteSighting(formData: FormData): Promise<void> {
  await requireAuth();
  // deleteMany: a second tap or another device that already deleted it is a no-op. Its photo goes by cascade.
  await prisma.breedSighting.deleteMany({ where: { id: String(formData.get("id") ?? "") } });
  revalidate();
}
