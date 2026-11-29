"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseDateKey } from "@/lib/format";
import { getTodayKey } from "@/lib/today";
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

  await prisma.breedSighting.create({ data: { breed, seenOn: new Date(`${date}T00:00:00Z`), place, note } });
  revalidate();
  return { ok: true, at: Date.now() };
}

export async function deleteSighting(formData: FormData): Promise<void> {
  await requireAuth();
  // deleteMany: a second tap or another device that already deleted it is a no-op.
  await prisma.breedSighting.deleteMany({ where: { id: String(formData.get("id") ?? "") } });
  revalidate();
}
