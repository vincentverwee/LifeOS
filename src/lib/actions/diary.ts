"use server";

import { requireAuth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { parseDateKey } from "@/lib/format";
import { getTodayKey } from "@/lib/today";
import { cleanBit, diaryBits, isMood, MAX_BIT_LENGTH, MAX_DIARY_LENGTH } from "@/lib/diary/onThisDay";
import { isClockMinutes, sleepMinutes } from "@/lib/diary/sleep";

export type DiaryFormState = { ok: true; at: number } | { ok: false; error: string } | null;

const utc = (key: string) => new Date(`${key}T00:00:00Z`);

function revalidate() {
  revalidatePath("/");
  revalidatePath("/diary", "layout");
}

/** The form's date, if valid and not in the future. */
async function readDate(formData: FormData): Promise<{ date: string } | { error: string }> {
  const date = parseDateKey(formData.get("date"));
  if (!date) return { error: "That date isn't valid." };
  if (date > (await getTodayKey())) return { error: "That day hasn't happened yet." };
  return { date };
}

const tooLong = `That day is full (${MAX_DIARY_LENGTH} characters). Edit it to make room.`;

/**
 * Adds one bit to the end of a day (a new line in its text), creating the day if needed.
 * Mood, sleep and energy are saved on their own by `setDiaryCheckIn`.
 */
export async function addDiaryBit(_prev: DiaryFormState, formData: FormData): Promise<DiaryFormState> {
  await requireAuth();
  const d = await readDate(formData);
  if ("error" in d) return { ok: false, error: d.error };

  const bit = cleanBit(String(formData.get("text") ?? ""));
  if (!bit) return { ok: false, error: "Write something first." };
  if (bit.length > MAX_BIT_LENGTH) return { ok: false, error: `Keep one bit to ${MAX_BIT_LENGTH} characters.` };

  const date = utc(d.date);
  const full = await prisma.$transaction(async (tx) => {
    // A new day: created in one go (another device creating it at the same moment is skipped).
    const { count } = await tx.diaryEntry.createMany({ data: [{ date, text: bit }], skipDuplicates: true });
    if (count === 1) return false;
    // An existing day: lock its row first, so two devices adding at once both keep their bit.
    await tx.$queryRaw`SELECT 1 FROM "DiaryEntry" WHERE "date" = ${d.date}::date FOR UPDATE`;
    const existing = await tx.diaryEntry.findUniqueOrThrow({ where: { date }, select: { text: true } });
    const text = [...diaryBits(existing.text), bit].join("\n");
    if (text.length > MAX_DIARY_LENGTH) return true;
    await tx.diaryEntry.update({ where: { date }, data: { text } });
    return false;
  });
  if (full) return { ok: false, error: tooLong };

  revalidate();
  return { ok: true, at: Date.now() };
}

/** Rewrites a whole day's bits, one per line. Emptying them keeps the day only if it has a check-in. */
export async function saveDiaryEntry(_prev: DiaryFormState, formData: FormData): Promise<DiaryFormState> {
  await requireAuth();
  const d = await readDate(formData);
  if ("error" in d) return { ok: false, error: d.error };

  const bits = diaryBits(String(formData.get("text") ?? ""));
  if (bits.length === 0) {
    const { count } = await prisma.diaryEntry.updateMany({
      where: { date: utc(d.date), OR: [{ mood: { not: null } }, { sleepHours: { not: null } }, { energy: { not: null } }] },
      data: { text: "" },
    });
    if (count === 0) return { ok: false, error: "Write something first, or delete the day." };
    revalidate();
    return { ok: true, at: Date.now() };
  }
  if (bits.some((b) => b.length > MAX_BIT_LENGTH)) {
    return { ok: false, error: `Keep each line to ${MAX_BIT_LENGTH} characters.` };
  }
  const text = bits.join("\n");
  if (text.length > MAX_DIARY_LENGTH) return { ok: false, error: `Keep the day to ${MAX_DIARY_LENGTH} characters.` };

  await prisma.diaryEntry.upsert({
    where: { date: utc(d.date) },
    create: { date: utc(d.date), text },
    update: { text },
  });
  revalidate();
  return { ok: true, at: Date.now() };
}

const CHECK_IN = { mood: isMood, energy: isMood } as const;
export type CheckInField = keyof typeof CHECK_IN;

const CHECK_IN_FIELDS = ["mood", "energy", "sleepHours", "bedtime", "wakeTime"] as const;
type ClearableField = (typeof CHECK_IN_FIELDS)[number];

/** Clears check-in fields; a day left with no bits and no check-in is deleted. */
async function clearCheckIn(date: Date, fields: ClearableField[]) {
  // Delete first: clearing the only thing on a day with no bits would break CHECK diary_entry.
  const othersEmpty = Object.fromEntries(CHECK_IN_FIELDS.filter((f) => !fields.includes(f)).map((f) => [f, null]));
  await prisma.$transaction([
    prisma.diaryEntry.deleteMany({ where: { date, text: "", ...othersEmpty } }),
    prisma.diaryEntry.updateMany({ where: { date }, data: Object.fromEntries(fields.map((f) => [f, null])) }),
  ]);
}

/**
 * Last night's sleep from the dial: bedtime + wake time (minutes after midnight), with
 * `sleepHours` worked out from them. Both empty = clear.
 */
export async function setDiarySleep(formData: FormData): Promise<void> {
  await requireAuth();
  const d = await readDate(formData);
  if ("error" in d) return;
  const read = (name: string) => {
    const raw = String(formData.get(name) ?? "");
    return raw ? Number(raw) : null;
  };
  const bedtime = read("bedtime");
  const wakeTime = read("wakeTime");
  const date = utc(d.date);
  if (bedtime === null && wakeTime === null) {
    await clearCheckIn(date, ["sleepHours", "bedtime", "wakeTime"]);
  } else {
    if (!isClockMinutes(bedtime) || !isClockMinutes(wakeTime)) return;
    const data = { bedtime, wakeTime, sleepHours: sleepMinutes(bedtime, wakeTime) / 60 };
    await prisma.diaryEntry.upsert({ where: { date }, create: { date, text: "", ...data }, update: data });
  }
  revalidate();
}

/**
 * Sets (or clears, with an empty value) a day's mood, energy or sleep at once, creating the day
 * with no bits yet if needed. Clearing the last of a day with no bits deletes the day.
 */
export async function setDiaryCheckIn(formData: FormData): Promise<void> {
  await requireAuth();
  const d = await readDate(formData);
  const field = String(formData.get("field")) as CheckInField;
  if ("error" in d || !Object.hasOwn(CHECK_IN, field)) return;
  const raw = String(formData.get("value") ?? "");
  const value = raw ? Number(raw) : null;
  if (value !== null && !CHECK_IN[field](value)) return;

  const date = utc(d.date);
  if (value !== null) {
    await prisma.diaryEntry.upsert({ where: { date }, create: { date, text: "", [field]: value }, update: { [field]: value } });
  } else {
    await clearCheckIn(date, [field]);
  }
  revalidate();
}

export async function deleteDiaryEntry(formData: FormData): Promise<void> {
  await requireAuth();
  const date = parseDateKey(formData.get("date"));
  if (date) await prisma.diaryEntry.deleteMany({ where: { date: utc(date) } });
  revalidate();
}
