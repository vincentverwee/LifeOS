"use server";

import { requireAuth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notifyPartnerStudying } from "@/lib/data/partner";
import { prisma } from "@/lib/prisma";
import { formatDate, parseDateKey, parseHours } from "@/lib/format";
import { knownError } from "@/lib/prismaErrors";
import { dayKeyIn, getTimeZone, getTodayKey } from "@/lib/today";
import type { Prisma } from "@/generated/prisma/client";
import { isCategoryColorSlot } from "@/lib/categoryPalette";
import { isLessonStatus, type LessonKind } from "@/lib/lessons/marks";
import { EXAM_KINDS, parseGrade, type ExamKind } from "@/lib/lessons/types";

function revalidateLessonRoutes() {
  revalidatePath("/"); // hub shows today's hours
  revalidatePath("/lessons", "layout");
}

const utc = (key: string) => new Date(`${key}T00:00:00Z`);

/** Weeks in the lesson grid are capped well above any real semester. */
const MAX_WEEK = 60;

export type LessonsResult = { ok: true } | { ok: false; error: string };

// --- Study entries ---

/**
 * The period an entry on `date` belongs to: the picked one if it covers the
 * date, else whichever period does.
 */
async function resolvePeriod(periodId: string, date: Date) {
  const picked = await prisma.studyPeriod.findUnique({
    where: { id: periodId },
    select: { id: true, name: true, startDate: true, endDate: true },
  });
  if (picked && date >= picked.startDate && date <= picked.endDate) return { ok: true as const, period: picked };
  const covering = await prisma.studyPeriod.findFirst({
    where: { startDate: { lte: date }, endDate: { gte: date } },
    orderBy: { startDate: "desc" },
    select: { id: true, name: true, startDate: true, endDate: true },
  });
  if (covering) return { ok: true as const, period: covering };
  return { ok: false as const, error: `No study period covers ${formatDate(date)}.` };
}

/**
 * Splits `hours` equally over the courses in whole hundredths: the first ones
 * take the leftover hundredths, so the parts always add up and none is negative.
 */
function splitHours(hours: number, parts: number): number[] {
  const cents = Math.round(hours * 100);
  const base = Math.floor(cents / parts);
  return Array.from({ length: parts }, (_, i) => (base + (i < cents % parts ? 1 : 0)) / 100);
}

/**
 * Saves `hours` on `dateKey` as StudyEntry rows, split over the courses. The
 * entry goes to whichever period covers the date. Shared by the form and the timer.
 */
async function saveStudyEntries(
  input: { periodId: string; dateKey: string; hours: number; courseIds: string[]; note: string | null },
  db: Prisma.TransactionClient = prisma
): Promise<{ ok: true; movedTo: string | null } | { ok: false; error: string }> {
  const { periodId, hours, courseIds, note } = input;
  const date = utc(input.dateKey);
  const target = await resolvePeriod(periodId, date);
  if (!target.ok) return target;

  const courses = courseIds.length
    ? await db.studyCourse.findMany({
        where: { id: { in: courseIds }, periodId: target.period.id },
        select: { id: true, countsAsStudy: true },
      })
    : [];
  if (courses.length !== courseIds.length) {
    return { ok: false, error: "Those courses belong to another period; pick them again." };
  }
  const mixed = mixedKindsError(courses);
  if (mixed) return { ok: false, error: mixed };

  if (hours > 0 && Math.round(hours * 100) < courses.length) {
    return { ok: false, error: "Too little time to split over that many courses." };
  }

  // Studied time is split over the courses. A 0 h day off is one row: it keeps
  // its course only when exactly one was picked. A day off on tracked courses keeps
  // the first one, or it would count as a study day off (no course = study).
  const split = courses.length > 0 && hours > 0;
  const shares = split ? splitHours(hours, courses.length) : [hours];
  await db.studyEntry.createMany({
    data: shares.map((share, i) => ({
      periodId: target.period.id,
      courseId: split
        ? courses[i].id
        : courses.length === 1 || (courses.length > 1 && !courses[0].countsAsStudy)
          ? courses[0].id
          : null,
      date,
      hours: share,
      note: i === 0 ? (note?.slice(0, 500) ?? null) : null,
    })),
  });
  return { ok: true, movedTo: target.period.id !== periodId ? target.period.name : null };
}

/** Study and tracked courses can't share one log: the time would be split between them. */
function mixedKindsError(courses: { countsAsStudy: boolean }[]): string | null {
  const kinds = new Set(courses.map((c) => c.countsAsStudy));
  return kinds.size > 1 ? "Log study courses and tracked ones (counts as study off) separately." : null;
}

export type StudyEntryFormState = ({ ok: true; hours: number; movedTo: string | null } | { ok: false; error: string }) | null;

export async function createStudyEntriesFromForm(
  _prev: StudyEntryFormState,
  formData: FormData
): Promise<StudyEntryFormState> {
  await requireAuth();
  const periodId = String(formData.get("periodId") ?? "");
  const hours = parseHours(String(formData.get("hours") ?? ""));
  const courseIds = formData.getAll("courseId").map(String).filter(Boolean);
  const noteRaw = formData.get("note");
  const note = typeof noteRaw === "string" && noteRaw.trim() ? noteRaw.trim() : null;

  if (hours === null) return { ok: false, error: "Enter a time, e.g. 1,5 or 1:30 or 90m." };
  if (hours > 24) return { ok: false, error: "That's more than a day." };
  if (hours === 0 && !note) return { ok: false, error: "Enter the hours studied, or add a note for a day off." };

  // No date (the form sends "" before hydration) means today; a bad one is an error.
  const rawDate = formData.get("date");
  const dateKey = rawDate ? parseDateKey(rawDate) : await getTodayKey();
  if (!dateKey) return { ok: false, error: "Pick a valid date." };
  if (dateKey > (await getTodayKey())) return { ok: false, error: "That date is in the future." };
  const saved = await saveStudyEntries({ periodId, dateKey, hours, courseIds, note });
  if (!saved.ok) return saved;

  revalidateLessonRoutes();
  return { ok: true, hours, movedTo: saved.movedTo };
}

// --- Study timer ---

const TIMER_ID = "current";
/** Longer than this is a forgotten timer, not a study session. */
const TIMER_MAX_HOURS = 12;

export async function startStudyTimer(input: {
  periodId: string;
  courseIds: string[];
  targetMinutes?: number | null;
}): Promise<LessonsResult> {
  await requireAuth();
  const courseIds = [...new Set(input.courseIds.map(String).filter(Boolean))];
  const targetMinutes = input.targetMinutes ?? null;
  if (targetMinutes !== null && !(Number.isInteger(targetMinutes) && targetMinutes >= 1 && targetMinutes <= TIMER_MAX_HOURS * 60)) {
    return { ok: false, error: `Pick a countdown between 1 minute and ${TIMER_MAX_HOURS} h.` };
  }
  // Stopping files the time under the period covering the start day, so check that one
  // now: a timer that can never be saved would only lose the session.
  const resolved = await resolvePeriod(input.periodId, utc(await getTodayKey()));
  if (!resolved.ok) return resolved;
  const period = resolved.period;
  let names: { name: string; countsAsStudy: boolean }[] = [];
  if (period.id !== input.periodId && courseIds.length) {
    return { ok: false, error: `Today falls in ${period.name}; start the timer from that period.` };
  }
  if (courseIds.length) {
    const courses = await prisma.studyCourse.findMany({
      where: { id: { in: courseIds }, periodId: period.id },
      select: { name: true, countsAsStudy: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    if (courses.length !== courseIds.length) return { ok: false, error: "Those courses belong to another period; pick them again." };
    const mixed = mixedKindsError(courses);
    if (mixed) return { ok: false, error: mixed };
    names = courses;
  }
  let startedAt: Date;
  try {
    ({ startedAt } = await prisma.studyTimer.create({ data: { id: TIMER_ID, periodId: period.id, courseIds, targetMinutes } }));
  } catch (error) {
    return knownError(error, { P2002: "A timer is already running." });
  }
  // Tracked time (countsAsStudy off) isn't studying; the tap doesn't wait for the other site.
  if (!names.length || names[0].countsAsStudy) {
    after(() => notifyPartnerStudying(startedAt, names.map((c) => c.name)));
  }
  revalidateLessonRoutes();
  return { ok: true };
}

export type StopStudyTimerResult = { ok: true; hours: number; movedTo: string | null } | { ok: false; error: string };

/** Saves the running timer as study time on the day it started, then removes it. */
export async function stopStudyTimer(): Promise<StopStudyTimerResult> {
  await requireAuth();
  const timer = await prisma.studyTimer.findUnique({ where: { id: TIMER_ID } });
  if (!timer) return { ok: false, error: "No timer is running." };

  const elapsedMs = Date.now() - timer.startedAt.getTime();
  // A countdown counts only once it reached 0, and then as exactly its length (coming back late adds nothing).
  // 2 s slack: the browser's clock may run a bit ahead of the server's.
  if (timer.targetMinutes !== null && elapsedMs < timer.targetMinutes * 60_000 - 2_000) {
    return { ok: false, error: "The countdown isn't done yet." };
  }
  const minutes = timer.targetMinutes ?? Math.floor(elapsedMs / 60_000);
  if (minutes < 1) return { ok: false, error: "Less than a minute so far; discard it instead." };
  const hours = Math.round((minutes / 60) * 100) / 100;
  if (hours > TIMER_MAX_HOURS) {
    return { ok: false, error: `The timer ran over ${TIMER_MAX_HOURS} h; discard it and log the time by hand.` };
  }

  // A session past midnight counts on the day it began.
  const dateKey = dayKeyIn(await getTimeZone(), timer.startedAt);
  // Courses deleted while the timer ran are dropped rather than failing the save.
  const existing = await prisma.studyCourse.findMany({ where: { id: { in: timer.courseIds } }, select: { id: true } });
  const courseIds = timer.courseIds.filter((id) => existing.some((c) => c.id === id));
  // With none left the time would save without a course, which counts as study: for
  // deleted tracked courses that's wrong, so only Discard is left.
  if (timer.courseIds.length > 0 && courseIds.length === 0) {
    return { ok: false, error: "The timer's courses were deleted; discard it and log the time by hand." };
  }

  const saved = await prisma.$transaction(async (tx) => {
    const result = await saveStudyEntries({ periodId: timer.periodId, dateKey, hours, courseIds, note: null }, tx);
    // deleteMany: a second tap that raced this one finds nothing and rolls back.
    if (result.ok && (await tx.studyTimer.deleteMany({ where: { id: TIMER_ID } })).count === 0) {
      throw new Error("Timer already stopped");
    }
    return result;
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message === "Timer already stopped") {
      return { ok: false as const, error: "That timer was already stopped." };
    }
    throw error;
  });
  if (!saved.ok) return saved;

  revalidateLessonRoutes();
  return { ok: true, hours, movedTo: saved.movedTo };
}

export async function discardStudyTimer(): Promise<LessonsResult> {
  await requireAuth();
  await prisma.studyTimer.deleteMany({ where: { id: TIMER_ID } });
  revalidateLessonRoutes();
  return { ok: true };
}

export async function updateStudyEntry(input: {
  id: string;
  hours: number;
  courseId: string | null;
  date: string;
  note: string | null;
}): Promise<LessonsResult> {
  await requireAuth();
  if (!Number.isFinite(input.hours) || input.hours < 0 || input.hours > 24) {
    return { ok: false, error: "Enter between 0 and 24 hours." };
  }
  const note = input.note?.trim().slice(0, 500) || null;
  if (input.hours === 0 && !note) return { ok: false, error: "A 0 h entry needs a note (a day off)." };
  // Editing never falls back to today: a cleared date field is a mistake.
  const dateKey = parseDateKey(input.date);
  if (!dateKey) return { ok: false, error: "Pick a valid date." };
  if (dateKey > (await getTodayKey())) return { ok: false, error: "That date is in the future." };

  const existing = await prisma.studyEntry.findUnique({
    where: { id: input.id },
    select: { periodId: true, course: { select: { countsAsStudy: true } } },
  });
  if (!existing) return { ok: false, error: "That entry no longer exists." };
  const date = utc(dateKey);
  const target = await resolvePeriod(existing.periodId, date);
  if (!target.ok) return target;
  // No course counts as study, so tracked time always keeps a tracked course.
  const wasStudy = existing.course?.countsAsStudy ?? true;
  let isStudy = true;
  if (input.courseId) {
    const course = await prisma.studyCourse.findFirst({ where: { id: input.courseId, periodId: target.period.id } });
    if (!course) return { ok: false, error: "That course isn't part of this period." };
    isStudy = course.countsAsStudy;
  }
  if (wasStudy !== isStudy) {
    return {
      ok: false,
      error: wasStudy ? "Pick a study course: this is study time." : "Pick a tracked course: this is tracked time, not study.",
    };
  }

  try {
    await prisma.studyEntry.update({
      where: { id: input.id },
      data: {
        periodId: target.period.id,
        courseId: input.courseId,
        date,
        hours: Math.round(input.hours * 100) / 100,
        note,
      },
    });
  } catch (e) {
    return knownError(e, { P2025: "That entry no longer exists.", P2003: "That course no longer exists." });
  }
  revalidateLessonRoutes();
  return { ok: true };
}

export async function deleteStudyEntry(id: string): Promise<LessonsResult> {
  await requireAuth();
  const deleted = await prisma.studyEntry.deleteMany({ where: { id } });
  if (deleted.count === 0) return { ok: false, error: "That entry no longer exists." };
  revalidateLessonRoutes();
  return { ok: true };
}

// --- Lesson grid ---

/** Sets one grid cell; a null status clears it. */
export async function setLessonMark(input: {
  courseId: string;
  week: number;
  kind: LessonKind;
  status: string | null;
}): Promise<LessonsResult> {
  await requireAuth();
  if (!Number.isInteger(input.week) || input.week < 1 || input.week > MAX_WEEK) {
    return { ok: false, error: "Invalid week." };
  }
  if (input.kind !== "HC" && input.kind !== "WC") return { ok: false, error: "Invalid lesson kind." };
  const where = { courseId_week_kind: { courseId: input.courseId, week: input.week, kind: input.kind } };

  if (input.status === null) {
    await prisma.lessonMark.deleteMany({ where: { courseId: input.courseId, week: input.week, kind: input.kind } });
  } else {
    if (!isLessonStatus(input.status)) return { ok: false, error: "Unknown status." };
    try {
      await prisma.lessonMark.upsert({
        where,
        create: { courseId: input.courseId, week: input.week, kind: input.kind, status: input.status },
        update: { status: input.status },
      });
    } catch (e) {
      // P2002: a parallel tap created the cell first; P2003: the course was deleted.
      return knownError(e, { P2002: "That cell changed meanwhile; tap again.", P2003: "That course no longer exists." });
    }
  }
  revalidateLessonRoutes();
  return { ok: true };
}

// --- Periods ---

export type StudyPeriodInput = {
  name: string;
  startDate: string;
  blokStart: string;
  endDate: string;
  goalHours: number;
  topDayHours: number;
};

function validatePeriod(input: StudyPeriodInput, { requireMonday = true } = {}): string | null {
  if (!input.name.trim()) return "Give the period a name.";
  if (input.name.trim().length > 60) return "Keep the name under 60 characters.";
  if (![input.startDate, input.blokStart, input.endDate].every((d) => parseDateKey(d))) {
    return "Pick the start, blok start and last exam dates.";
  }
  // Lesson weeks are 7-day blocks from the start, so they must line up with Mon-Sun weeks.
  if (requireMonday && utc(input.startDate).getUTCDay() !== 1) return "The start date must be a Monday (lesson week 1).";
  if (!(input.startDate <= input.blokStart && input.blokStart <= input.endDate)) {
    return "Dates must be in order: start ≤ blok start ≤ last exam.";
  }
  if (!(input.goalHours > 0 && input.goalHours <= 24)) return "Daily goal must be between 0 and 24 h.";
  if (!(input.topDayHours > 0 && input.topDayHours <= 24)) return "Top day must be between 0 and 24 h.";
  return null;
}

function periodData(input: StudyPeriodInput) {
  return {
    name: input.name.trim(),
    startDate: utc(input.startDate),
    blokStart: utc(input.blokStart),
    endDate: utc(input.endDate),
    goalHours: input.goalHours,
    topDayHours: input.topDayHours,
  };
}

export async function createStudyPeriod(
  input: StudyPeriodInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  await requireAuth();
  const error = validatePeriod(input);
  if (error) return { ok: false, error };
  let period;
  try {
    period = await prisma.studyPeriod.create({ data: periodData(input), select: { id: true } });
  } catch (e) {
    return knownError(e, { P2002: "A period with that name already exists." });
  }
  revalidateLessonRoutes();
  return { ok: true, id: period.id };
}

export async function updateStudyPeriod(input: StudyPeriodInput & { id: string }): Promise<LessonsResult> {
  await requireAuth();
  // Older imported periods may start on another weekday; only a changed start must be a Monday.
  const current = await prisma.studyPeriod.findUnique({ where: { id: input.id }, select: { startDate: true } });
  const error = validatePeriod(input, {
    requireMonday: !current || current.startDate.toISOString().slice(0, 10) !== input.startDate,
  });
  if (error) return { ok: false, error };
  try {
    await prisma.studyPeriod.update({ where: { id: input.id }, data: periodData(input) });
  } catch (e) {
    return knownError(e, {
      P2002: "A period with that name already exists.",
      P2025: "That period no longer exists.",
    });
  }
  revalidateLessonRoutes();
  return { ok: true };
}

export async function deleteStudyPeriod(id: string): Promise<LessonsResult> {
  await requireAuth();
  await prisma.studyPeriod.deleteMany({ where: { id } });
  revalidateLessonRoutes();
  return { ok: true };
}

// --- Courses ---

/** `grade`: as typed, "" = none (kept while "Counts as study" is off, like hasWc). */
export type StudyCourseInput = { name: string; color: string; hasWc: boolean; countsAsStudy: boolean; grade?: string };

/** `currentName`: a course's existing name may stay longer than the limit (from before it). */
function validateCourse(input: StudyCourseInput, currentName?: string): string | null {
  const name = input.name.trim();
  if (!name) return "Give the course a name.";
  if (name.length > 40 && name !== currentName) return "Keep the name short (40 characters at most).";
  if (!isCategoryColorSlot(input.color)) return "Pick a colour.";
  const grade = parseGrade(input.grade ?? "");
  if (!grade.ok) return grade.error;
  return null;
}

const gradeOf = (input: StudyCourseInput) => {
  const parsed = parseGrade(input.grade ?? "");
  return parsed.ok ? parsed.grade : null;
};

export async function createStudyCourse(periodId: string, input: StudyCourseInput): Promise<LessonsResult> {
  await requireAuth();
  const error = validateCourse(input);
  if (error) return { ok: false, error };
  const name = input.name.trim();
  const last = await prisma.studyCourse.findFirst({ where: { periodId }, orderBy: { sortOrder: "desc" } });
  try {
    await prisma.studyCourse.create({
      data: {
        periodId,
        name,
        color: input.color,
        hasWc: input.hasWc,
        countsAsStudy: input.countsAsStudy !== false,
        grade: gradeOf(input),
        sortOrder: (last?.sortOrder ?? 0) + 10,
      },
    });
  } catch (e) {
    return knownError(e, {
      P2002: `${name} already exists in this period.`,
      P2003: "That period no longer exists.",
    });
  }
  revalidateLessonRoutes();
  return { ok: true };
}

export async function updateStudyCourse(id: string, input: StudyCourseInput): Promise<LessonsResult> {
  await requireAuth();
  const current = await prisma.studyCourse.findUnique({ where: { id }, select: { name: true } });
  if (!current) return { ok: false, error: "That course no longer exists." };
  const error = validateCourse(input, current.name);
  if (error) return { ok: false, error };
  const name = input.name.trim();
  try {
    await prisma.studyCourse.update({
      where: { id },
      data: { name, color: input.color, hasWc: input.hasWc, countsAsStudy: input.countsAsStudy !== false, grade: gradeOf(input) },
    });
  } catch (e) {
    return knownError(e, {
      P2002: `${name} already exists in this period.`,
      P2025: "That course no longer exists.",
    });
  }
  revalidateLessonRoutes();
  return { ok: true };
}

/**
 * A study course's logged hours stay, without a course. A tracked course's entries go
 * with it: without a course they would count as study.
 */
export async function deleteStudyCourse(id: string): Promise<LessonsResult> {
  await requireAuth();
  await prisma.$transaction([
    prisma.studyEntry.deleteMany({ where: { courseId: id, course: { countsAsStudy: false } } }),
    prisma.studyCourse.deleteMany({ where: { id } }),
  ]);
  revalidateLessonRoutes();
  return { ok: true };
}

// --- Exams ---

export async function createStudyExam(input: {
  courseId: string;
  date: string;
  kind: ExamKind;
  note: string | null;
}): Promise<LessonsResult> {
  await requireAuth();
  if (!parseDateKey(input.date)) return { ok: false, error: "Pick a date." };
  if (!EXAM_KINDS.includes(input.kind)) return { ok: false, error: "Invalid kind." };
  const course = await prisma.studyCourse.findUnique({ where: { id: input.courseId }, select: { id: true } });
  if (!course) return { ok: false, error: "Pick a course." };
  await prisma.studyExam.create({
    data: { courseId: course.id, date: utc(input.date), kind: input.kind, note: input.note?.trim().slice(0, 200) || null },
  });
  revalidateLessonRoutes();
  return { ok: true };
}

export async function updateStudyExam(input: {
  id: string;
  courseId: string;
  date: string;
  kind: ExamKind;
  note: string | null;
}): Promise<LessonsResult> {
  await requireAuth();
  if (!parseDateKey(input.date)) return { ok: false, error: "Pick a date." };
  if (!EXAM_KINDS.includes(input.kind)) return { ok: false, error: "Invalid kind." };
  const course = await prisma.studyCourse.findUnique({ where: { id: input.courseId }, select: { id: true } });
  if (!course) return { ok: false, error: "Pick a course." };
  const { count } = await prisma.studyExam.updateMany({
    where: { id: input.id },
    data: { courseId: course.id, date: utc(input.date), kind: input.kind, note: input.note?.trim().slice(0, 200) || null },
  });
  if (count === 0) return { ok: false, error: "This one was already deleted." };
  revalidateLessonRoutes();
  return { ok: true };
}

export async function deleteStudyExam(id: string): Promise<LessonsResult> {
  await requireAuth();
  await prisma.studyExam.deleteMany({ where: { id } });
  revalidateLessonRoutes();
  return { ok: true };
}

// --- Plan ---

export async function createStudyPlan(input: {
  periodId: string;
  date: string;
  courseId: string | null;
  note: string | null;
}): Promise<LessonsResult> {
  await requireAuth();
  if (!parseDateKey(input.date)) return { ok: false, error: "Pick a date." };
  const note = input.note?.trim() || null;
  if (note && note.length > 80) return { ok: false, error: "Keep the note under 80 characters." };
  if (!note && !input.courseId) return { ok: false, error: "Pick a course or write a note." };
  const period = await prisma.studyPeriod.findUnique({
    where: { id: input.periodId },
    select: { id: true, startDate: true, endDate: true },
  });
  if (!period) return { ok: false, error: "This period was deleted." };
  const date = utc(input.date);
  if (date < period.startDate || date > period.endDate) return { ok: false, error: "That day is outside this period." };
  if (input.courseId) {
    const course = await prisma.studyCourse.findFirst({
      where: { id: input.courseId, periodId: period.id, countsAsStudy: true },
      select: { id: true },
    });
    if (!course) return { ok: false, error: "Pick a course." };
  }
  await prisma.studyPlan.create({ data: { periodId: period.id, courseId: input.courseId, date, note } });
  revalidateLessonRoutes();
  return { ok: true };
}

export async function deleteStudyPlan(id: string): Promise<LessonsResult> {
  await requireAuth();
  await prisma.studyPlan.deleteMany({ where: { id } });
  revalidateLessonRoutes();
  return { ok: true };
}
