import "server-only";
import { prisma } from "@/lib/prisma";
import { dayKeyIn } from "@/lib/timeZone";
import { dayKey, formatCurrency, formatDuration } from "@/lib/format";
import { addDays, weekdayOf } from "@/lib/reminders/schedule";
import { describeSince, isDue } from "@/lib/reminders/routines";
import { getReminders } from "@/lib/data/reminders";
import { getRoutines } from "@/lib/data/routines";
import { getAllPeriods, getPeriodData, getRunningPeriods } from "@/lib/data";
import { budgetGlance } from "@/lib/data/budgetGlance";
import { getStudyPlans, getStudyTimer, loadStudyPeriods } from "@/lib/data/lessons";
import { computePeriodStats } from "@/lib/lessons/stats";
import { monthRange, prevMonth, studyWeek } from "@/lib/review/week";
import { getReview } from "@/lib/data/review";
import { FALLBACK_TZ } from "@/lib/timeZone";
import { isPushKind, parsePushTimes, type PushPayload } from "@/lib/push/kinds";
import { isKindDueNow, minuteIn, rentDateIn, weekBudget } from "@/lib/push/window";
import { sendPush } from "@/lib/push/send";
import { weatherLine } from "@/lib/push/weather";
import { getDueSubscriptions, getSubscriptions } from "@/lib/data/subscriptions";
import { isDue as isSubscriptionDue } from "@/lib/subscriptions/schedule";
import { byNextBirthday, getPeople } from "@/lib/data/people";
import { BIRTHDAY_HEADS_UP_DAYS } from "@/lib/people/birthdays";
import { getLiveWorkout, getWorkoutsGlance } from "@/lib/data/workouts";
import { mascotName } from "@/lib/mascots";
import { THEME } from "@/lib/theme";
import type { WeekProgress } from "@/lib/workouts/stats";

// Runs every 15 minutes (GitHub Actions → /api/push/cron). Each notification has
// a window in the device's local time, from its chosen time (PushSubscription.times,
// else the default in kinds.ts) on, and a key in PushSent, so it goes out once, on
// the first run inside its window where there's something to say.

const TIMER_NUDGE_HOURS = 3;
const EXAM_HEADS_UP_DAYS = [0, 1, 3, 7];
const DIGEST_MAX_ITEMS = 4;
/** The digest's body on a morning with nothing on and no weather. */
const DIGEST_EMPTY = "Nothing on the list today.";
const KEEP_SENT_DAYS = 45;
/** Names listed in the review's Last done line before "+N". */
const WEEK_MAX_NAMES = 2;

function inDays(days: number): string {
  return days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
}

/** "2 workouts to go" while this week's goal can still be made, else null. */
function workoutsToGo(week: WeekProgress): string | null {
  if (week.goal === null || week.met || !week.reachable) return null;
  return `${week.left} ${week.left === 1 ? "workout" : "workouts"} to go`;
}

async function digest(todayKey: string): Promise<PushPayload | null> {
  const [{ open }, routines, subscriptions, { period }, running, people, workouts] = await Promise.all([
    getReminders(todayKey),
    getRoutines(todayKey),
    getSubscriptions(),
    loadStudyPeriods(undefined, todayKey),
    getAllPeriods().then((all) => getRunningPeriods(all, todayKey).find((p) => p.type === "cycle")),
    getPeople(todayKey),
    getWorkoutsGlance(todayKey),
  ]);

  const dueSubscriptions = subscriptions.filter((s) => isSubscriptionDue(s, todayKey));
  const todo = [
    ...open.map((r) => r.title),
    ...routines.filter((r) => isDue(r, todayKey)).map((r) => `${r.name} · ${describeSince(r.lastDoneOn, todayKey).toLowerCase()}`),
    ...dueSubscriptions.map((s) => `Log ${s.name} ${formatCurrency(s.amount)}`),
    ...people
      .filter((p) => p.catchUp)
      .map((p) => `Message ${p.name} · last in touch ${describeSince(p.lastContactOn, todayKey).toLowerCase()}`),
  ];
  const lines = todo.slice(0, DIGEST_MAX_ITEMS);
  if (todo.length > DIGEST_MAX_ITEMS) lines.push(`+${todo.length - DIGEST_MAX_ITEMS} more`);

  if (period) {
    for (const { exam, course, daysUntil } of computePeriodStats(period, todayKey).upcomingExams) {
      if (EXAM_HEADS_UP_DAYS.includes(daysUntil)) lines.push(`${course?.name ?? "?"} ${exam.kind} ${inDays(daysUntil)}`);
    }
    // Today's study plan (Lessons → Plan) on one line.
    const names = new Map(period.courses.map((c) => [c.id, c.name]));
    const planned = (await getStudyPlans(period.id))
      .filter((p) => p.date === todayKey)
      .map((p) => [p.courseId ? names.get(p.courseId) : null, p.note].filter(Boolean).join(" · "));
    if (planned.length) lines.push(`Study plan: ${planned.join(", ")}`);
  }

  const tomorrow = addDays(todayKey, 1);
  const month = running ? await getPeriodData(running) : null;
  if (month && month.rent > 0 && month.rentDay) {
    if (rentDateIn(tomorrow, month.rentDay) === tomorrow) lines.push(`Rent ${formatCurrency(month.rent)} tomorrow`);
  }
  for (const s of subscriptions) {
    if (s.isActive && s.nextDueOn === tomorrow) lines.push(`${s.name} ${formatCurrency(s.amount)} renews tomorrow`);
  }

  // Birthdays a week ahead, the day before and on the day; a nudge while there's no gift yet.
  // (People to catch up with are in the to-do lines above, like on Reminders.)
  const peopleLines: string[] = [];
  for (const p of byNextBirthday(people)) {
    if (!BIRTHDAY_HEADS_UP_DAYS.includes(p.next.daysUntil)) continue;
    const age = p.next.turning !== null ? ` (${p.next.turning})` : "";
    const gift = p.next.daysUntil > 0 && p.openGifts === 0 ? " · no gift idea yet" : "";
    peopleLines.push(`${p.name}'s birthday ${inDays(p.next.daysUntil)}${age}${gift}`);
  }
  lines.push(...peopleLines);

  // The weekly workout goal, from Friday on while it can still be made.
  const toGo = workoutsToGo(workouts.week);
  if (toGo && [5, 6, 0].includes(weekdayOf(todayKey))) {
    lines.push(`Workout goal: ${toGo}, ${workouts.week.daysLeft} ${workouts.week.daysLeft === 1 ? "day" : "days"} left`);
  }

  // Sent every morning, also with nothing on: the runner adds the weather or a quiet line.
  return {
    title: todo.length ? `${todo.length} to do today` : "Good morning",
    body: lines.join("\n"),
    // Renewals to log are confirmed on Budget Today; everything else to do is in Reminders.
    url:
      todo.length === 0
        ? peopleLines.length && lines.length === peopleLines.length
          ? "/people"
          : lines.length
            ? "/lessons"
            : "/"
        : todo.length === dueSubscriptions.length
          ? "/budget"
          : "/reminders",
    tag: "digest",
  };
}

async function studyEvening(todayKey: string): Promise<PushPayload | null> {
  const [{ period }, timer] = await Promise.all([loadStudyPeriods(undefined, todayKey), getStudyTimer()]);
  if (!period || timer || todayKey < period.startDate || todayKey > period.endDate) return null;
  const today = period.entries.filter((e) => e.date === todayKey);
  const hours = today.reduce((sum, e) => sum + e.hours, 0);
  if (hours === 0 && today.some((e) => e.note)) return null; // logged as a day off
  if (hours >= period.goalHours) return null;
  return {
    title: "Study",
    body: hours === 0
      ? `Nothing logged today. Goal: ${formatDuration(period.goalHours)}.`
      : `${formatDuration(hours)} of ${formatDuration(period.goalHours)} today.`,
    url: "/lessons/add",
    tag: "study-evening",
  };
}

/** When today needs a workout to make the week's goal and none is done or running yet. */
async function workoutGoal(todayKey: string): Promise<PushPayload | null> {
  const { week, live } = await getWorkoutsGlance(todayKey);
  const toGo = workoutsToGo(week);
  if (!toGo || !week.behind || week.todayDone || live) return null;
  return {
    title: "Workout",
    body: `${toGo} this week, ${week.daysLeft} ${week.daysLeft === 1 ? "day" : "days"} left. ${mascotName("workouts", THEME)} believes in you.`,
    url: "/workouts",
    tag: "workout-goal",
  };
}

async function budgetEvening(todayKey: string): Promise<PushPayload | null> {
  const glance = await budgetGlance(todayKey);
  if (!glance) return null;
  if (!glance.loggedToday) {
    return { title: "Budget", body: "No expenses logged today. Anything to add?", url: "/budget/add", tag: "budget-evening" };
  }
  if (glance.over) {
    return { title: "Budget", body: `${glance.amount} ${glance.label}.`, url: "/budget", tag: "budget-evening" };
  }
  return null;
}

/** Up to WEEK_MAX_NAMES names, then "+N". */
function names(list: string[]): string {
  const shown = list.slice(0, WEEK_MAX_NAMES).join(", ");
  return list.length > WEEK_MAX_NAMES ? `${shown} +${list.length - WEEK_MAX_NAMES}` : shown;
}

/** Sunday evening: Monday–today in one notification, a line per part that has something to say. */
async function weekReview(todayKey: string): Promise<PushPayload | null> {
  const monday = addDays(todayKey, -6);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const from = new Date(`${monday}T00:00:00Z`);
  const to = new Date(`${todayKey}T00:00:00Z`);
  const overlaps = { startDate: { lte: to }, endDate: { gte: from } };

  const [spent, cycles, trips, { period }, routines, subscriptionsLogged, dueSubscriptions] = await Promise.all([
    prisma.expense.aggregate({ where: { date: { gte: from, lte: to } }, _sum: { amount: true } }),
    prisma.budgetCycle.findMany({ where: overlaps, select: { startingBudget: true, startDate: true, endDate: true } }),
    prisma.trip.findMany({ where: overlaps, select: { totalBudget: true, startDate: true, endDate: true } }),
    loadStudyPeriods(undefined, todayKey),
    getRoutines(todayKey),
    prisma.expense.aggregate({
      where: { subscriptionId: { not: null }, date: { gte: from, lte: to } },
      _count: true,
      _sum: { amount: true },
    }),
    getDueSubscriptions(todayKey),
  ]);
  const lines: string[] = [];

  // Money: every expense of the week against each day's share of the budget
  // running that day (a trip wins over the month, as everywhere else).
  const ranges = [
    ...trips.map((t) => ({ budget: t.totalBudget.toNumber(), start: dayKey(t.startDate), end: dayKey(t.endDate) })),
    ...cycles.map((c) => ({ budget: c.startingBudget.toNumber(), start: dayKey(c.startDate), end: dayKey(c.endDate) })),
  ];
  const budget = weekBudget(monday, ranges);
  const total = spent._sum.amount?.toNumber() ?? 0;
  if (budget > 0) {
    lines.push(
      total > budget
        ? `Spent ${formatCurrency(total)}, ${formatCurrency(total - budget)} over the week's ${formatCurrency(budget)}`
        : `Spent ${formatCurrency(total)} of the week's ${formatCurrency(budget)}`
    );
  } else if (total > 0) {
    lines.push(`Spent ${formatCurrency(total)}`);
  }

  // Study: the daily goal for each day of the week inside the period, days off left out.
  // (the same maths as the weekly review's Study card)
  if (period && period.startDate <= todayKey && monday <= period.endDate) {
    const study = studyWeek(days, period, period.entries);
    if (study.goalDays > 0) {
      lines.push(
        `Studied ${formatDuration(study.hours)} of ${formatDuration(study.goalDays * period.goalHours)} · goal met ${study.atGoal} of ${study.goalDays} days`
      );
    }
  }

  // Last done: what got done this week, and what's waiting.
  const done = routines.reduce((sum, r) => sum + r.recent.filter((d) => d >= monday).length, 0);
  const due = routines.filter((r) => isDue(r, todayKey)).map((r) => r.name);
  const nudged = routines.some((r) => r.everyDays !== null);
  if (done > 0 || nudged) {
    const status = due.length ? `${due.length} due (${names(due)})` : nudged ? "nothing due" : "";
    lines.push(`Last done: ${done} done${status ? ` · ${status}` : ""}`);
  }

  // Subscriptions: renewals logged this week, and any still waiting.
  const logged = subscriptionsLogged._count;
  if (logged > 0 || dueSubscriptions.length > 0) {
    const parts = [];
    if (logged > 0) parts.push(`${logged} logged (${formatCurrency(subscriptionsLogged._sum.amount?.toNumber() ?? 0)})`);
    if (dueSubscriptions.length > 0) parts.push(`${dueSubscriptions.length} to log`);
    lines.push(`Subscriptions: ${parts.join(" · ")}`);
  }

  if (lines.length === 0) return null;
  return { title: "Your week", body: lines.join("\n"), url: "/review", tag: "week" };
}

const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });

/** The 1st: last month in a few lines (the same numbers as /review?month=), each only when there's something. */
async function monthReview(todayKey: string): Promise<PushPayload | null> {
  const month = prevMonth(todayKey.slice(0, 7));
  const { first, last } = monthRange(month);
  const prev = monthRange(prevMonth(month));
  // The timezone only nudges which day a moment-stamped row (tracks, reminders) falls on.
  const s = await getReview({ first, last, prevFirst: prev.first, prevLast: prev.last }, todayKey, FALLBACK_TZ, true);
  const lines: string[] = [];
  const m = s.money;
  if (m.budget > 0) lines.push(`Spent ${formatCurrency(m.total)} of ${formatCurrency(m.budget)}`);
  else if (m.total > 0) lines.push(`Spent ${formatCurrency(m.total)}`);
  if (s.study && s.study.hours > 0) lines.push(`Studied ${formatDuration(s.study.hours)}`);
  if (s.beer.pints > 0) lines.push(`${Math.round(s.beer.pints * 10) / 10} pints`);
  if (s.workouts.sessions > 0) lines.push(`${s.workouts.sessions} ${s.workouts.sessions === 1 ? "workout" : "workouts"}`);
  if (s.diary.written > 0) lines.push(`Diary on ${s.diary.written} of ${s.days.length} days`);
  if (lines.length === 0) return null;
  const name = monthName.format(new Date(`${first}T00:00:00Z`));
  return { title: `Your ${name}`, body: lines.join("\n"), url: `/review?month=${month}`, tag: "month" };
}

/** The study timer and the workout session, each once it's been running for TIMER_NUDGE_HOURS. */
async function timerNudges(now: Date): Promise<{ key: string; payload: PushPayload }[]> {
  const [timer, live] = await Promise.all([getStudyTimer(), getLiveWorkout()]);
  const nudges: { key: string; payload: PushPayload }[] = [];
  if (timer) {
    const started = new Date(timer.startedAt);
    const hours = (now.getTime() - started.getTime()) / 3_600_000;
    const names = timer.courses.map((c) => c.name).join(", ");
    if (timer.targetMinutes) {
      // A finished countdown saves when the page is open; this brings you back to it.
      if (hours * 60 >= timer.targetMinutes) {
        nudges.push({
          key: `timer:${started.getTime()}`,
          payload: {
            title: "Countdown done 🎉",
            body: `${names ? `${names}: ` : ""}tap to save your time.`,
            url: "/lessons/add",
            tag: "study-timer",
          },
        });
      }
    } else if (hours >= TIMER_NUDGE_HOURS) {
      nudges.push({
        key: `timer:${started.getTime()}`,
        payload: {
          title: names ? `Still studying ${names}?` : "Still studying?",
          body: `The timer has been running for ${Math.floor(hours)} h. Tap to stop it.`,
          url: "/lessons/add",
          tag: "study-timer",
        },
      });
    }
  }
  if (live) {
    const started = new Date(live.workout.startedAt);
    const hours = (now.getTime() - started.getTime()) / 3_600_000;
    if (hours >= TIMER_NUDGE_HOURS) {
      nudges.push({
        key: `session:${started.getTime()}`,
        payload: {
          title: `Still training? ${live.workout.activity.name}`,
          body: `The session has been running for ${Math.floor(hours)} h. Tap to finish it.`,
          url: "/workouts/session",
          tag: "workout-session",
        },
      });
    }
  }
  return nudges;
}

/** Claims a PushSent key; false when another run already has it. */
async function claim(key: string): Promise<boolean> {
  try {
    await prisma.pushSent.create({ data: { key } });
    return true;
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return false;
    throw error;
  }
}

export type PushRunResult = { devices: number; sent: string[]; failed: string[] };

export async function runPushSchedule(now = new Date()): Promise<PushRunResult> {
  await prisma.pushSent.deleteMany({ where: { sentAt: { lt: new Date(now.getTime() - KEEP_SENT_DAYS * 86_400_000) } } });
  const subscriptions = await prisma.pushSubscription.findMany();
  const sent: string[] = [];
  const failed: string[] = [];

  // Loaded once per run, whatever the number of devices. A load that throws is
  // forgotten, so the next device tries again.
  const cache = new Map<string, Promise<PushPayload | null>>();
  const once = (name: string, load: () => Promise<PushPayload | null>) => {
    if (!cache.has(name)) cache.set(name, load().catch((error) => (cache.delete(name), Promise.reject(error))));
    return cache.get(name)!;
  };
  let timers: ReturnType<typeof timerNudges> | null = null;

  for (const sub of subscriptions) {
    const todayKey = dayKeyIn(sub.timeZone, now);
    const minute = minuteIn(sub.timeZone, now);
    const times = parsePushTimes(sub.times);

    for (const kind of sub.kinds.filter(isPushKind)) {
      if (kind === "partner-study" || kind === "partner-wish") continue; // sent by /api/partner/*, not on a schedule
      // One failing query or send must not hold up the other devices and kinds.
      try {
        const outgoing: { key: string; payload: PushPayload }[] = [];
        if (kind === "timer") {
          timers ??= timerNudges(now).catch((error) => ((timers = null), Promise.reject(error)));
          outgoing.push(...(await timers));
        } else {
          if (!isKindDueNow(kind, minute, times, todayKey)) continue;
          const key = `${kind}:${todayKey}`;
          if (await prisma.pushSent.findUnique({ where: { key: `${sub.id}:${key}` } })) continue;
          const load = {
            digest,
            "study-evening": studyEvening,
            "budget-evening": budgetEvening,
            week: weekReview,
            month: monthReview,
            "workout-goal": workoutGoal,
          }[kind];
          let payload = await once(`${kind}:${todayKey}`, () => load(todayKey));
          // The digest goes out every morning: weather on top, then the day's lines.
          if (kind === "digest" && payload) {
            const weather = await weatherLine(sub, todayKey);
            const body = [weather, payload.body].filter(Boolean).join("\n") || DIGEST_EMPTY;
            payload = { ...payload, body };
          }
          if (payload) outgoing.push({ key, payload });
        }

        for (const { key, payload } of outgoing) {
          const sentKey = `${sub.id}:${key}`;
          if (!(await claim(sentKey))) continue;
          if (await sendPush(sub, payload)) {
            sent.push(sentKey);
          } else {
            // Not delivered (or the device is gone): let a later run try again.
            await prisma.pushSent.deleteMany({ where: { key: sentKey } });
          }
        }
      } catch (error) {
        console.error("Push schedule failed", sub.id, kind, error);
        failed.push(`${sub.id}:${kind}`);
      }
    }
  }
  return { devices: subscriptions.length, sent, failed };
}
