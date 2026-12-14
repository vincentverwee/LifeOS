import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { dayKey } from "@/lib/format";
import { isCategoryColorSlot } from "@/lib/categoryPalette";
import { isLessonStatus } from "@/lib/lessons/marks";
import { EXAM_KINDS, type ExamKind, type StudyPeriod, type StudyTimerState } from "@/lib/lessons/types";
import { computePeriodStats, phaseLabel, pickCurrentPeriod } from "@/lib/lessons/stats";

const fullInclude = {
  courses: {
    orderBy: [{ sortOrder: "asc" as const }, { name: "asc" as const }],
    include: { exams: { orderBy: { date: "asc" as const } }, lessons: true },
  },
  entries: { orderBy: [{ date: "asc" as const }, { createdAt: "asc" as const }] },
};

function findFullPeriod(id: string) {
  return prisma.studyPeriod.findUnique({ where: { id }, include: fullInclude });
}

type FullRow = NonNullable<Awaited<ReturnType<typeof findFullPeriod>>>;

type HeaderRow = {
  id: string;
  name: string;
  startDate: Date;
  blokStart: Date;
  endDate: Date;
  goalHours: { toNumber(): number };
  topDayHours: { toNumber(): number };
};

function toHeader(p: HeaderRow) {
  return {
    id: p.id,
    name: p.name,
    startDate: dayKey(p.startDate),
    blokStart: dayKey(p.blokStart),
    endDate: dayKey(p.endDate),
    goalHours: p.goalHours.toNumber(),
    topDayHours: p.topDayHours.toNumber(),
  };
}

/** Entries that count as study: no course, or a course with `countsAsStudy` on. */
export const STUDY_ENTRY_WHERE = { OR: [{ courseId: null }, { course: { countsAsStudy: true } }] };

function toStudyPeriod(p: FullRow): StudyPeriod {
  const allCourses = p.courses.map((c) => ({
    id: c.id,
    name: c.name,
    color: isCategoryColorSlot(c.color) ? c.color : ("blue" as const),
    sortOrder: c.sortOrder,
    hasWc: c.hasWc,
    countsAsStudy: c.countsAsStudy,
    grade: c.grade !== null ? c.grade.toNumber() : null,
  }));
  const tracked = new Set(allCourses.filter((c) => !c.countsAsStudy).map((c) => c.id));
  const allEntries = p.entries.map((e) => ({
    id: e.id,
    date: dayKey(e.date),
    hours: e.hours.toNumber(),
    courseId: e.courseId,
    note: e.note,
  }));
  const isTracked = (e: { courseId: string | null }) => e.courseId !== null && tracked.has(e.courseId);
  // Study pages read courses/entries/exams/marks only, so tracked time can't leak into them.
  const studyCourses = p.courses.filter((c) => !tracked.has(c.id));
  return {
    ...toHeader(p),
    courses: allCourses.filter((c) => c.countsAsStudy),
    entries: allEntries.filter((e) => !isTracked(e)),
    trackedCourses: allCourses.filter((c) => !c.countsAsStudy),
    trackedEntries: allEntries.filter(isTracked),
    exams: studyCourses
      .flatMap((c) =>
        c.exams.map((x) => ({
          id: x.id,
          courseId: c.id,
          date: dayKey(x.date),
          kind: (EXAM_KINDS as readonly string[]).includes(x.kind) ? (x.kind as ExamKind) : "exam",
          note: x.note,
        }))
      )
      .sort((a, b) => a.date.localeCompare(b.date)),
    marks: studyCourses.flatMap((c) =>
      c.lessons
        .filter((m) => isLessonStatus(m.status))
        .map((m) => ({
          courseId: c.id,
          week: m.week,
          kind: m.kind === "WC" ? ("WC" as const) : ("HC" as const),
          status: m.status as StudyPeriod["marks"][number]["status"],
        }))
    ),
  };
}

export type LoadedStudyPeriods = {
  /** every period, newest first; only `period` has its courses, exams and grid */
  periods: StudyPeriod[];
  /** the `?period=` one, else the one running today (or the latest), in full */
  period: StudyPeriod | null;
};

/**
 * The period a page shows, in full, plus all periods for the switcher. With
 * `peerEntries` the other periods carry their entries as date + hours (enough
 * for the pace comparisons and per-period totals); without, they're headers only.
 */
export async function loadStudyPeriods(
  requestedId: string | undefined,
  todayKey: string,
  { peerEntries = false }: { peerEntries?: boolean } = {}
): Promise<LoadedStudyPeriods> {
  // Peers only need hours per day: one summed row per period and day, not every entry.
  const [headers, days] = await Promise.all([
    prisma.studyPeriod.findMany({ orderBy: { startDate: "desc" } }),
    peerEntries
      ? prisma.studyEntry.groupBy({
          by: ["periodId", "date"],
          where: STUDY_ENTRY_WHERE,
          _sum: { hours: true },
          orderBy: [{ periodId: "asc" }, { date: "asc" }],
        })
      : [],
  ]);
  const entriesOf = new Map<string, { date: Date; hours: number }[]>();
  for (const d of days) {
    const list = entriesOf.get(d.periodId) ?? [];
    list.push({ date: d.date, hours: d._sum.hours?.toNumber() ?? 0 });
    entriesOf.set(d.periodId, list);
  }
  const rows = headers.map((p) => ({ ...p, entries: entriesOf.get(p.id) ?? [] }));
  const lean: StudyPeriod[] = rows.map((p) => ({
    ...toHeader(p),
    courses: [],
    exams: [],
    marks: [],
    trackedCourses: [],
    trackedEntries: [],
    entries: p.entries.map((e, i) => ({
      id: `${p.id}:${i}`,
      date: dayKey(e.date),
      hours: e.hours,
      courseId: null,
      note: null,
    })),
  }));

  const picked = resolveStudyPeriod(lean, requestedId, todayKey);
  const row = picked ? await findFullPeriod(picked.id) : null;
  const period = row ? toStudyPeriod(row) : null;
  return { periods: period ? lean.map((p) => (p.id === period.id ? period : p)) : lean, period };
}

/** The `?period=` one, else the period running today (or the latest). */
export function resolveStudyPeriod<T extends { id: string; startDate: string; endDate: string }>(
  periods: T[],
  requestedId: string | undefined,
  todayKey: string
): T | null {
  return periods.find((p) => p.id === requestedId) ?? pickCurrentPeriod(periods, todayKey);
}

export type LessonsGlance = {
  todayHours: number;
  weekHours: number;
  week: { label: string; hours: number }[];
  goalHours: number;
  status: string;
  nextExam: { label: string; daysUntil: number } | null;
  timer: StudyTimerState | null;
};

/** For the home tile. */
async function loadLessonsGlance(todayKey: string): Promise<LessonsGlance | null> {
  const [{ period }, timer] = await Promise.all([loadStudyPeriods(undefined, todayKey), getStudyTimer()]);
  if (!period) return null;
  const stats = computePeriodStats(period, todayKey);
  const next = stats.upcomingExams[0];
  return {
    todayHours: stats.todayHours ?? 0,
    weekHours: stats.weekHours,
    week: stats.week.map(({ label, hours }) => ({ label, hours })),
    goalHours: period.goalHours,
    status: phaseLabel(stats.phase),
    nextExam: next
      ? { label: `${next.course?.name ?? "?"} ${next.exam.kind}`, daysUntil: next.daysUntil }
      : null,
    timer,
  };
}
/** Cached per request: the Home tile and its mascot's mood share one load. */
export const getLessonsGlance = cache(loadLessonsGlance);

export type TrackedEntry = {
  id: string;
  date: string;
  hours: number;
  note: string | null;
  courseId: string;
  periodId: string;
  /** Groups the overview: the same activity has a course per semester. */
  courseName: string;
  color: ReturnType<typeof slot>;
  periodName: string;
};

const slot = (color: string) => (isCategoryColorSlot(color) ? color : ("blue" as const));

/**
 * Tracked time (courses with `countsAsStudy` off) from `sinceKey` on, across every
 * semester, newest first. Only /lessons/tracked and the Today card read this.
 */
export async function getTrackedEntries(sinceKey: string): Promise<TrackedEntry[]> {
  const rows = await prisma.studyEntry.findMany({
    where: { date: { gte: new Date(`${sinceKey}T00:00:00Z`) }, course: { countsAsStudy: false } },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      date: true,
      hours: true,
      note: true,
      course: { select: { id: true, name: true, color: true } },
      period: { select: { id: true, name: true } },
    },
  });
  return rows.flatMap((r) =>
    r.course
      ? [
          {
            id: r.id,
            date: dayKey(r.date),
            hours: r.hours.toNumber(),
            note: r.note,
            courseId: r.course.id,
            courseName: r.course.name,
            color: slot(r.course.color),
            periodId: r.period.id,
            periodName: r.period.name,
          },
        ]
      : []
  );
}

/** Study hours (entries that count as study, every semester) per day since `sinceKey`, for comparing with tracked time. */
export async function getStudyDays(sinceKey: string): Promise<{ date: string; hours: number }[]> {
  const rows = await prisma.studyEntry.groupBy({
    by: ["date"],
    where: { date: { gte: new Date(`${sinceKey}T00:00:00Z`) }, ...STUDY_ENTRY_WHERE },
    _sum: { hours: true },
  });
  return rows.map((r) => ({ date: dayKey(r.date), hours: r._sum.hours?.toNumber() ?? 0 })).filter((r) => r.hours > 0);
}

/**
 * Graded study courses of every period with their logged hours, by period id: enough for
 * each period's hours per point (`periodHoursPerPoint`) while other periods load as headers.
 */
export async function getGradeSummaries(): Promise<Map<string, { hours: number; grade: number | null }[]>> {
  const courses = await prisma.studyCourse.findMany({
    where: { countsAsStudy: true, grade: { not: null } },
    select: { id: true, periodId: true, grade: true },
  });
  if (courses.length === 0) return new Map();
  const sums = await prisma.studyEntry.groupBy({
    by: ["courseId"],
    where: { courseId: { in: courses.map((c) => c.id) } },
    _sum: { hours: true },
  });
  const hoursOf = new Map(sums.map((r) => [r.courseId, r._sum.hours?.toNumber() ?? 0]));
  const byPeriod = new Map<string, { hours: number; grade: number | null }[]>();
  for (const c of courses) {
    const list = byPeriod.get(c.periodId) ?? [];
    list.push({ hours: hoursOf.get(c.id) ?? 0, grade: c.grade?.toNumber() ?? null });
    byPeriod.set(c.periodId, list);
  }
  return byPeriod;
}

/** Every tracked course (any semester), for editing entries on /lessons/tracked. */
export async function getTrackedCourses() {
  const rows = await prisma.studyCourse.findMany({
    where: { countsAsStudy: false },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, color: true, sortOrder: true, hasWc: true, countsAsStudy: true, periodId: true },
  });
  return rows.map((c) => ({ ...c, color: slot(c.color), grade: null }));
}

/** The running study timer with its courses (in course order), or null. */
async function loadStudyTimer(): Promise<StudyTimerState | null> {
  const timer = await prisma.studyTimer.findUnique({ where: { id: "current" } });
  if (!timer) return null;
  const courses = timer.courseIds.length
    ? await prisma.studyCourse.findMany({
        where: { id: { in: timer.courseIds } },
        select: { id: true, name: true, color: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      })
    : [];
  return {
    periodId: timer.periodId,
    startedAt: timer.startedAt.toISOString(),
    targetMinutes: timer.targetMinutes,
    courses: courses.map((c) => ({ ...c, color: isCategoryColorSlot(c.color) ? c.color : "blue" })),
  };
}

/** Per request, so Home's Lessons tile and its alert dots share one query. */
export const getStudyTimer = cache(loadStudyTimer);

export type StudyPlanItem = { id: string; date: string; courseId: string | null; note: string | null };

/** A period's planned items (Lessons → Plan), oldest day first. */
export async function getStudyPlans(periodId: string): Promise<StudyPlanItem[]> {
  const rows = await prisma.studyPlan.findMany({
    where: { periodId },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    select: { id: true, date: true, courseId: true, note: true },
  });
  return rows.map((r) => ({ ...r, date: dayKey(r.date) }));
}
