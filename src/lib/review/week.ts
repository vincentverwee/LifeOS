import { formatKm, formatMinutes } from "@/lib/workouts/types";
import type { MascotAnimal, MascotKind } from "@/components/icons/mascotProps";
import { formatCurrency, formatDuration, formatLiters, plural } from "@/lib/format";
import { mondayOf } from "@/lib/lessons/stats";
import { litersOf, pintsOf } from "@/lib/monthStats";
import { budgetOfDays, type BudgetRange } from "@/lib/push/window";
import { addDays, weekdayOf } from "@/lib/reminders/schedule";
import { diaryBits } from "@/lib/diary/onThisDay";
import { mascotName } from "@/lib/mascots";
import { WASH_ROUTINE_SOURCE } from "@/lib/wardrobe/types";
import { HABITS, isHabitKey } from "@/lib/reminders/habits";

/*
 * The weekly review (/review): one Mon–Sun week told as tap-through cards, each
 * narrated by its section's mascot. Pure: src/lib/data/review.ts fetches the
 * rows, summarizeWeek() adds them up, buildStory() turns that into cards.
 */

export const WIN_MAX = 280;
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LIST_MAX = 6;

/* ---------- which week ---------- */

/** On Sunday the week that's ending, any other day the last full one. */
export function defaultWeek(todayKey: string): string {
  const monday = mondayOf(todayKey);
  return weekdayOf(todayKey) === 0 ? monday : addDays(monday, -7);
}

/** A `?week=` value: a Monday no later than this week's. */
export function parseWeek(raw: unknown, todayKey: string): string | null {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  if (Number.isNaN(new Date(`${raw}T00:00:00Z`).getTime()) || weekdayOf(raw) !== 1) return null;
  return raw <= mondayOf(todayKey) ? raw : null;
}

/** The days from `first` to `last` (default: the week from `first`), stopping at today for the running span. */
export function weekDays(first: string, todayKey: string, last = addDays(first, 6)): string[] {
  const days: string[] = [];
  for (let d = first; d <= last && d <= todayKey; d = addDays(d, 1)) days.push(d);
  return days;
}

/* ---------- which month ---------- */

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** First and last day of a "YYYY-MM". */
export function monthRange(month: string): { first: string; last: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { first: `${month}-01`, last: `${month}-${String(last).padStart(2, "0")}` };
}

/** The month before a "YYYY-MM". */
export function prevMonth(month: string): string {
  return addDays(`${month}-01`, -1).slice(0, 7);
}

/** On the month's last day the month that's ending, any other day the last full one. */
export function defaultMonth(todayKey: string): string {
  const month = todayKey.slice(0, 7);
  return monthRange(month).last === todayKey ? month : prevMonth(month);
}

/** A `?month=` value: a "YYYY-MM" no later than this month. */
export function parseMonth(raw: unknown, todayKey: string): string | null {
  if (typeof raw !== "string" || !MONTH.test(raw)) return null;
  return raw <= todayKey.slice(0, 7) ? raw : null;
}

/* ---------- raw rows → week summary ---------- */

export type RawExpense = {
  date: string;
  amount: number;
  category: string;
  pintPrice: number | null;
  pints: number | null;
  sizeMl: number | null;
  pub: string | null;
};

export type RawStudyEntry = { date: string; hours: number; note: string | null };

export type WeekRaw = {
  /** The first day: a Monday for a week, the 1st for a month. */
  monday: string;
  /** The last day; default the Sunday after `monday`. */
  end?: string;
  todayKey: string;
  expenses: RawExpense[];
  prevExpenses: RawExpense[];
  budgetRanges: BudgetRange[];
  studyPeriod: { startDate: string; endDate: string; goalHours: number } | null;
  studyEntries: RawStudyEntry[];
  prevStudyHours: number;
  diary: { date: string; text: string; mood: number | null; sleepHours?: number | null }[];
  routineLogs: { name: string; source: string | null }[];
  /** Daily habit ticks this week. */
  habitLogs: { habit: string; doneOn: string }[];
  remindersDone: string[];
  outfitWears: { name: string }[];
  itemWears: number;
  recipes: string[];
  trips: { title: string; start: string | null; end: string | null; stops: string[] }[];
  /** Finished workouts this week, and how many last week's same days had. */
  workouts: { date: string; activity: string; minutes: number; km: number | null }[];
  prevWorkouts: number;
  /** Crates this week: tracks added ("Artist – Title"), sets played, 303 patterns saved, ear-training rounds. */
  crates: { tracks: string[]; sets: string[]; patterns: number; rounds: number };
  workoutGoal: number | null;
  win: string | null;
  /** A month's weekly wins. */
  wins?: string[];
};

export type StudyWeek = {
  hours: number;
  goalHours: number;
  goalDays: number;
  atGoal: number;
  daysOff: number;
  perDay: number[];
};

/**
 * Study over `days`: hours per day, and the daily goal for each day inside the
 * period that isn't a day off (0 h that day, with a note). Shared with the Sunday push.
 */
export function studyWeek(
  days: string[],
  period: { startDate: string; endDate: string; goalHours: number },
  entries: RawStudyEntry[]
): StudyWeek {
  const totals = new Map<string, number>();
  for (const e of entries) totals.set(e.date, (totals.get(e.date) ?? 0) + e.hours);
  // A day off = nothing studied that day and a note saying so (as On this day counts it).
  const off = new Set(entries.filter((e) => e.hours === 0 && e.note && !totals.get(e.date)).map((e) => e.date));
  const goalDays = days.filter((d) => d >= period.startDate && d <= period.endDate && !off.has(d));
  const perDay = days.map((d) => round2(totals.get(d) ?? 0));
  return {
    hours: round2(perDay.reduce((a, b) => a + b, 0)),
    goalHours: period.goalHours,
    goalDays: goalDays.length,
    atGoal: goalDays.filter((d) => (totals.get(d) ?? 0) >= period.goalHours).length,
    daysOff: days.filter((d) => off.has(d)).length,
    perDay,
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export type WeekSummary = {
  monday: string;
  days: string[];
  money: {
    total: number;
    budget: number;
    prevTotal: number;
    perDay: number[];
    categories: { name: string; amount: number }[];
  };
  study: StudyWeek | null;
  prevStudyHours: number;
  beer: { pints: number; liters: number; pubs: string[]; prevPints: number };
  /** `sleep` = average hours a night over the nights logged, null when none. */
  diary: { moods: (number | null)[]; written: number; bits: number; best: string | null; sleep: number | null };
  lastDone: { name: string; count: number }[];
  /** Daily habits: ticks per day (Mon…) and per habit, most first; null when none were ticked. */
  habits: { perDay: number[]; total: number; possible: number; byHabit: { name: string; count: number }[] } | null;
  remindersDone: string[];
  wardrobe: { outfits: { name: string; count: number }[]; itemWears: number; washes: number };
  recipes: string[];
  trips: { title: string; days: number; stops: string[] }[];
  workouts: {
    sessions: number;
    minutes: number;
    km: number;
    activities: { name: string; count: number }[];
    goal: number | null;
    prevSessions: number;
  };
  crates: { tracks: string[]; sets: string[]; patterns: number; rounds: number };
  win: string | null;
  wins: string[];
};

function counted(names: string[]): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const n of names) map.set(n, (map.get(n) ?? 0) + 1);
  return [...map].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function beerOf(expenses: RawExpense[]) {
  let pints = 0;
  let liters = 0;
  for (const e of expenses) {
    const n = pintsOf(e);
    pints += n;
    liters += litersOf(n, e.sizeMl);
  }
  return { pints, liters };
}

const WASH_SOURCES = new Set(Object.values(WASH_ROUTINE_SOURCE));

export function summarizeWeek(raw: WeekRaw): WeekSummary {
  const days = weekDays(raw.monday, raw.todayKey, raw.end);
  const inWeek = (d: string) => days.includes(d);
  const expenses = raw.expenses.filter((e) => inWeek(e.date));

  const categories = new Map<string, number>();
  for (const e of expenses) categories.set(e.category, (categories.get(e.category) ?? 0) + e.amount);

  const diary = raw.diary.filter((d) => inWeek(d.date));
  const slept = diary.flatMap((d) => (d.sleepHours == null ? [] : [d.sleepHours]));
  const best = [...diary]
    .filter((d) => diaryBits(d.text).length > 0)
    .sort((a, b) => (b.mood ?? 0) - (a.mood ?? 0) || b.date.localeCompare(a.date))[0];

  const beer = beerOf(expenses);
  return {
    monday: raw.monday,
    days,
    money: {
      total: round2(expenses.reduce((s, e) => s + e.amount, 0)),
      budget: round2(budgetOfDays(days, raw.budgetRanges)),
      prevTotal: round2(raw.prevExpenses.reduce((s, e) => s + e.amount, 0)),
      perDay: days.map((d) => round2(expenses.filter((e) => e.date === d).reduce((s, e) => s + e.amount, 0))),
      categories: [...categories]
        .map(([name, amount]) => ({ name, amount: round2(amount) }))
        .filter((c) => c.amount > 0)
        .sort((a, b) => b.amount - a.amount),
    },
    study: raw.studyPeriod ? studyWeek(days, raw.studyPeriod, raw.studyEntries.filter((e) => inWeek(e.date))) : null,
    prevStudyHours: round2(raw.prevStudyHours),
    beer: {
      pints: beer.pints,
      liters: beer.liters,
      pubs: [...new Set(expenses.filter((e) => e.pub && pintsOf(e) > 0).map((e) => e.pub as string))],
      prevPints: beerOf(raw.prevExpenses).pints,
    },
    diary: {
      moods: days.map((d) => diary.find((e) => e.date === d)?.mood ?? null),
      written: diary.filter((d) => diaryBits(d.text).length > 0).length,
      bits: diary.reduce((s, d) => s + diaryBits(d.text).length, 0),
      best: best ? diaryBits(best.text).at(-1) ?? null : null,
      sleep: slept.length > 0 ? Math.round((slept.reduce((s, h) => s + h, 0) / slept.length) * 10) / 10 : null,
    },
    lastDone: counted(raw.routineLogs.filter((l) => !l.source || !WASH_SOURCES.has(l.source)).map((l) => l.name)),
    habits: (() => {
      const logs = raw.habitLogs.filter((l) => inWeek(l.doneOn) && isHabitKey(l.habit));
      if (logs.length === 0) return null;
      return {
        perDay: days.map((d) => logs.filter((l) => l.doneOn === d).length),
        total: logs.length,
        possible: days.length * HABITS.length,
        byHabit: HABITS.map((h) => ({ name: h.label, count: logs.filter((l) => l.habit === h.key).length })).sort(
          (a, b) => b.count - a.count
        ),
      };
    })(),
    remindersDone: raw.remindersDone,
    wardrobe: {
      outfits: counted(raw.outfitWears.map((w) => w.name)),
      itemWears: raw.itemWears,
      washes: raw.routineLogs.filter((l) => l.source && WASH_SOURCES.has(l.source)).length,
    },
    recipes: [...new Set(raw.recipes)],
    // A long stay (a whole Erasmus) shouldn't fill every week: only trips that
    // started or ended this week, or reached a new stop.
    trips: raw.trips
      .filter((t) => t.stops.length > 0 || (t.start && inWeek(t.start)) || (t.end && inWeek(t.end)))
      .map((t) => ({
        title: t.title,
        days: days.filter((d) => t.start && d >= t.start && d <= (t.end ?? t.start)).length,
        stops: t.stops,
      }))
      .filter((t) => t.days > 0),
    workouts: (() => {
      const list = raw.workouts.filter((w) => inWeek(w.date));
      return {
        sessions: list.length,
        minutes: list.reduce((n, w) => n + w.minutes, 0),
        km: round2(list.reduce((n, w) => n + (w.km ?? 0), 0)),
        activities: counted(list.map((w) => w.activity)),
        // The goal is per week: scaled to the span (a month ≈ 4.3 weeks).
        goal: raw.workoutGoal === null ? null : Math.round((raw.workoutGoal * days.length) / 7),
        prevSessions: raw.prevWorkouts,
      };
    })(),
    crates: raw.crates,
    win: raw.win,
    wins: raw.wins ?? [],
  };
}

/* ---------- summary → story cards ---------- */

export type StoryCard = {
  key: string;
  kind: MascotKind;
  /** The mascot's name, or null for the plain sheep/cat. */
  speaker: string | null;
  line: string;
  big: { value: string; label: string }[];
  list?: string[];
  quote?: string;
  /** Bars per day (Mon…), heights relative to the largest or the goal line. */
  bars?: { labels: string[]; values: number[]; goal?: number; format: "money" | "hours" | "count" };
  moods?: { values: (number | null)[]; labels: string[] };
  /** The last card: the win of the week. */
  outro?: boolean;
};

/** Stable pick from `lines` for this week, so a reload says the same thing. */
function pickLine(lines: string[], seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return lines[h % lines.length];
}

function fill(line: string, values: Record<string, string>): string {
  return line.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
}

export type Span = "week" | "month";

function versusLast(now: number, before: number, unit: (n: number) => string, span: Span): string {
  const diff = round2(now - before);
  if (diff === 0) return `same as last ${span}`;
  return `${diff > 0 ? "+" : "−"}${unit(Math.abs(diff))} vs last ${span}`;
}

const ITEM_MAX = 32;

/** At most LIST_MAX chips, each cut to ITEM_MAX characters. */
function shortList(items: string[]): string[] {
  const cut = items.map((i) => (i.length > ITEM_MAX ? `${i.slice(0, ITEM_MAX - 1).trimEnd()}…` : i));
  return cut.length > LIST_MAX ? [...cut.slice(0, LIST_MAX - 1), `+${cut.length - LIST_MAX + 1} more`] : cut;
}

const pints = (n: number) => plural(Math.round(n * 10) / 10, "pint", "pints");

export function buildStory(week: WeekSummary, animal: MascotAnimal, span: Span = "week"): StoryCard[] {
  const seed = (key: string) => `${week.monday}:${key}`;
  const labels = span === "week" ? week.days.map((d) => DAY_LABELS[(weekdayOf(d) + 6) % 7]) : week.days.map((d) => String(Number(d.slice(8))));
  const cards: StoryCard[] = [];
  const say = (kind: Exclude<MascotKind, "plain">) => mascotName(kind, animal);
  // The narration is written for a week; a month says the same with "month".
  const pick = (lines: string[], s: string) => (span === "week" ? pickLine(lines, s) : pickLine(lines, s).replace(/\bweek\b/g, "month"));
  const versus = (now: number, before: number, unit: (n: number) => string) => versusLast(now, before, unit, span);

  // Money
  const m = week.money;
  if (m.total > 0 || m.budget > 0) {
    const over = m.budget > 0 && m.total > m.budget;
    const vars = { left: formatCurrency(m.budget - m.total), over: formatCurrency(m.total - m.budget) };
    const line =
      m.budget <= 0
        ? pick(["Here's where the money went.", "I counted every coin."], seed("money"))
        : over
          ? pick(
              ["{over} over the week's budget. Let's keep an eye on that.", "Hm. {over} more than planned this week.", "{over} over. Next week we tighten the purse."],
              seed("money")
            )
          : pick(["{left} to spare. I approve.", "Under budget, {left} left. Splendid.", "Nicely done: {left} left of the week's budget."], seed("money"));
    cards.push({
      key: "money",
      kind: "budget",
      speaker: say("budget"),
      line: fill(line, vars),
      big: [
        { value: formatCurrency(m.total), label: m.budget > 0 ? `of ${formatCurrency(m.budget)}` : "spent" },
        { value: versus(m.total, m.prevTotal, formatCurrency), label: "" },
      ],
      bars: { labels, values: m.perDay, format: "money" },
      list: m.categories.slice(0, 3).map((c) => `${c.name} · ${formatCurrency(c.amount)}`),
    });
  }

  // Study
  const s = week.study;
  if (s && (s.hours > 0 || s.goalDays > 0)) {
    const target = s.goalDays * s.goalHours;
    const share = target > 0 ? s.hours / target : 1;
    const line =
      share >= 1
        ? pick(["Top marks: the goal is met.", "Exemplary studying this week.", "Goal reached. I'm quite proud."], seed("study"))
        : share >= 0.6
          ? pick(["Solid work, nearly at the goal.", "A good week of studying. A little more next time?"], seed("study"))
          : pick(["A quieter week with the books.", "Let's open the books a bit more next week."], seed("study"));
    cards.push({
      key: "study",
      kind: "lessons",
      speaker: say("lessons"),
      line,
      big: [
        { value: formatDuration(s.hours), label: target > 0 ? `of ${formatDuration(target)}` : "studied" },
        ...(s.goalDays > 0 ? [{ value: `${s.atGoal} of ${s.goalDays}`, label: "days at the goal" }] : []),
        { value: versus(s.hours, week.prevStudyHours, formatDuration), label: "" },
      ],
      bars: { labels, values: s.perDay, goal: s.goalHours, format: "hours" },
    });
  }

  // Workouts
  const wo = week.workouts;
  if (wo.sessions > 0) {
    const met = wo.goal !== null && wo.sessions >= wo.goal;
    const line =
      wo.goal === null
        ? pick(["You got moving this week. Good stuff.", "Sweat, done. Nice work.", "Every session counts!"], seed("workouts"))
        : met
          ? pick(["Goal smashed. That's the spirit!", "Every session in. I'm proud of you.", "Goal: done. Rest well."], seed("workouts"))
          : pick(["Some good sessions. Next week we go again.", "Not quite the goal, but you showed up.", "A start! Let's build on it."], seed("workouts"));
    cards.push({
      key: "workouts",
      kind: "workouts",
      speaker: say("workouts"),
      line,
      big: [
        { value: plural(wo.sessions, "workout", "workouts"), label: wo.goal !== null ? `of ${wo.goal}` : "done" },
        { value: formatMinutes(wo.minutes), label: wo.km > 0 ? formatKm(wo.km) : "moving" },
        { value: versus(wo.sessions, wo.prevSessions, (n) => plural(n, "workout", "workouts")), label: "" },
      ],
      list: shortList(wo.activities.map((a) => (a.count > 1 ? `${a.name} ×${a.count}` : a.name))),
    });
  }

  // Crates
  const cr = week.crates;
  if (cr.tracks.length + cr.sets.length + cr.patterns + cr.rounds > 0) {
    cards.push({
      key: "crates",
      kind: "crates",
      speaker: say("crates"),
      line:
        cr.sets.length > 0
          ? pick(["You played out this week. Respect.", "Decks warm, crowd happy?", "A set in the books!"], seed("crates"))
          : cr.patterns + cr.rounds > 0
            ? pick(["That 303 is starting to squelch.", "Acid practice, nice. Keep the ears sharp.", "More resonance, always."], seed("crates"))
            : pick(["Fresh records in the crates.", "Good digging this week.", "The crates are growing."], seed("crates")),
      big: [
        { value: plural(cr.tracks.length, "track", "tracks"), label: "added" },
        ...(cr.sets.length > 0 ? [{ value: plural(cr.sets.length, "set", "sets"), label: "played" }] : []),
        ...(cr.patterns + cr.rounds > 0 ? [{ value: plural(cr.patterns, "pattern", "patterns"), label: `${plural(cr.rounds, "ear round", "ear rounds")}` }] : []),
      ],
      list: shortList([...cr.sets.map((s) => `Played ${s}`), ...cr.tracks]),
    });
  }

  // Beer
  const b = week.beer;
  if (b.pints > 0) {
    cards.push({
      key: "beer",
      kind: "beer",
      speaker: say("beer"),
      line: pick(
        b.pints >= (8 * week.days.length) / 7
          ? ["Quite the week at the bar!", "Cheers to a busy week of pints."]
          : ["Cheers! A few good pints.", "A nice pint or two this week."],
        seed("beer")
      ),
      big: [
        { value: pints(b.pints), label: formatLiters(Math.round(b.liters * 10) / 10) },
        ...(b.pubs.length > 0 ? [{ value: plural(b.pubs.length, "pub", "pubs"), label: "visited" }] : []),
        { value: versus(b.pints, b.prevPints, (n) => pints(n)), label: "" },
      ],
      list: shortList(b.pubs),
    });
  }

  // Diary
  const d = week.diary;
  if (d.written > 0 || d.sleep !== null) {
    cards.push({
      key: "diary",
      kind: "diary",
      speaker: say("diary"),
      line: d.best
        ? pick(["My favourite bit this week:", "This one made me smile:"], seed("diary"))
        : pick([d.written > 0 ? "You kept the diary this week." : "Here's how you slept this week."], seed("diary")),
      quote: d.best ?? undefined,
      big: [
        ...(d.written > 0
          ? [
              { value: `${d.written} of ${week.days.length}`, label: "days written" },
              { value: plural(d.bits, "bit", "bits"), label: "in all" },
            ]
          : []),
        ...(d.sleep !== null ? [{ value: `${d.sleep.toLocaleString("en-GB")} h`, label: "sleep a night" }] : []),
      ],
      moods: d.moods.some((x) => x !== null) ? { values: d.moods, labels } : undefined,
    });
  }

  // Last done + finished reminders
  const doneCount = week.lastDone.reduce((sum, r) => sum + r.count, 0);
  if (doneCount > 0 || week.remindersDone.length > 0) {
    cards.push({
      key: "done",
      kind: "reminders",
      speaker: say("reminders"),
      line: pick(["Tick, tick, tick. All done!", "Look at everything you got done.", "Nothing slipped by me this week."], seed("done")),
      big: [
        ...(doneCount > 0 ? [{ value: String(doneCount), label: doneCount === 1 ? "thing done" : "things done" }] : []),
        ...(week.remindersDone.length > 0
          ? [{ value: String(week.remindersDone.length), label: week.remindersDone.length === 1 ? "reminder ticked off" : "reminders ticked off" }]
          : []),
      ],
      list: shortList([...week.lastDone.map((r) => (r.count > 1 ? `${r.name} ×${r.count}` : r.name)), ...week.remindersDone]),
    });
  }

  // Daily habits
  const h = week.habits;
  if (h) {
    const share = h.total / h.possible;
    const hardest = h.byHabit.at(-1)!;
    cards.push({
      key: "habits",
      kind: "reminders",
      speaker: say("reminders"),
      line:
        share >= 0.7
          ? pick(["Look at those habits stack up!", "Healthy and happy, that's the week."], seed("habits"))
          : share >= 0.4
            ? pick(["A good bunch of little habits.", "Small things, every day. Nice."], seed("habits"))
            : pick(["A few habits made it in. Every one counts.", "Small steps. Next week, one more."], seed("habits")),
      big: [
        { value: `${h.total}/${h.possible}`, label: "habits ticked" },
        { value: `${Math.round(share * 100)}%`, label: "of the week" },
      ],
      bars: { labels, values: h.perDay, goal: HABITS.length, format: "count" },
      list: shortList([
        ...h.byHabit.slice(0, 3).filter((x) => x.count > 0).map((x) => `${x.name} ×${x.count}`),
        `Hardest: ${hardest.name}`,
      ]),
    });
  }

  // Wardrobe
  const w = week.wardrobe;
  const outfitWears = w.outfits.reduce((sum, o) => sum + o.count, 0);
  if (outfitWears > 0 || w.washes > 0 || w.itemWears > 0) {
    cards.push({
      key: "wardrobe",
      kind: "wardrobe",
      speaker: say("wardrobe"),
      line: pick(["Looking sharp this week.", "Cosy and clean, just how I like it.", "What a well-dressed week."], seed("wardrobe")),
      big: [
        ...(outfitWears > 0 ? [{ value: plural(outfitWears, "outfit", "outfits"), label: "worn" }] : []),
        ...(w.washes > 0 ? [{ value: plural(w.washes, "load", "loads"), label: "washed" }] : []),
        ...(outfitWears === 0 && w.itemWears > 0 ? [{ value: plural(w.itemWears, "piece", "pieces"), label: "worn" }] : []),
      ],
      list: shortList(w.outfits.map((o) => (o.count > 1 ? `${o.name} ×${o.count}` : o.name))),
    });
  }

  // Recipes
  if (week.recipes.length > 0) {
    cards.push({
      key: "recipes",
      kind: "recipes",
      speaker: say("recipes"),
      line: pick(["Magnifique! You cooked this week.", "Something smelled delicious.", "Bon appétit!"], seed("recipes")),
      big: [{ value: plural(week.recipes.length, "recipe", "recipes"), label: "made" }],
      list: shortList(week.recipes),
    });
  }

  // Trips
  if (week.trips.length > 0) {
    const roadDays = Math.max(...week.trips.map((t) => t.days));
    cards.push({
      key: "trips",
      kind: "waypoint",
      speaker: say("waypoint"),
      line: pick(["Adventure! Where to next?", "On the road again.", "What a trip."], seed("trips")),
      big: [{ value: plural(roadDays, "day", "days"), label: "on the road" }],
      list: shortList(week.trips.flatMap((t) => [t.title, ...t.stops.map((s) => `· ${s}`)])),
    });
  }

  const intro: StoryCard = {
    key: "intro",
    kind: "plain",
    speaker: null,
    line: pick([cards.length > 0 ? "Here's your week. Tap to go on." : "A quiet week: nothing logged."], seed("intro")),
    big: [{ value: plural(cards.length, "part", "parts"), label: "to look back on" }],
  };
  const outro: StoryCard =
    span === "week"
      ? { key: "outro", kind: "plain", speaker: null, line: "And the win of the week?", big: [], outro: true }
      : {
          key: "outro",
          kind: "plain",
          speaker: null,
          line: week.wins.length > 0 ? "Your wins this month:" : "No wins written down this month.",
          big: [],
          list: week.wins,
          outro: true,
        };
  return [intro, ...cards, outro];
}
