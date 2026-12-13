// Pure "last done" math on "YYYY-MM-DD" keys.
import { daysBetween } from "./schedule";

export type Routine = {
  id: string;
  name: string;
  everyDays: number | null;
  /** "YYYY-MM-DD", null = never done */
  lastDoneOn: string | null;
  /** Latest logs first ("YYYY-MM-DD"), at most a handful. */
  recent: string[];
  /** Logged by another feature (see `routineLink`); null = ticked by hand. */
  source: string | null;
};

/** `Routine.source` of an item done whenever an expense in that budget category is logged. */
export const CATEGORY_SOURCE_PREFIX = "budget-category:";

export function categorySource(categoryId: string): string {
  return CATEGORY_SOURCE_PREFIX + categoryId;
}

/** The linked budget category's id, or null when the source isn't a category link. */
export function categoryIdOf(source: string | null): string | null {
  return source?.startsWith(CATEGORY_SOURCE_PREFIX) ? source.slice(CATEGORY_SOURCE_PREFIX.length) || null : null;
}

/** `Routine.source` prefix of the wash items ("wardrobe-wash-coloured" / "-white", one per load). */
export const WASH_SOURCE_PREFIX = "wardrobe-wash";

/** Ticked / back-dated by hand in Last done: ordinary items and the wash items (also logged from Wardrobe → Wash). */
export function isHandLogged(source: string | null): boolean {
  return source === null || source.startsWith(WASH_SOURCE_PREFIX);
}

/**
 * Where an item that another feature logs is done instead of ticking it here; null for
 * items ticked here. "budget-category:<id>" = an expense in that category
 * (src/lib/data/categoryRoutines.ts).
 */
export function routineLink(source: string | null): { href: string; label: string; from: string } | null {
  const categoryId = categoryIdOf(source);
  if (categoryId) {
    return { href: `/budget/expenses?category=${encodeURIComponent(categoryId)}`, label: "Budget", from: "Budget expenses" };
  }
  return null;
}

export function daysSince(lastDoneOn: string | null, todayKey: string): number | null {
  return lastDoneOn === null ? null : daysBetween(lastDoneOn, todayKey);
}

/** Has a nudge and it's been at least that long (or never done). */
export function isDue(routine: Pick<Routine, "everyDays" | "lastDoneOn">, todayKey: string): boolean {
  if (routine.everyDays === null) return false;
  const days = daysSince(routine.lastDoneOn, todayKey);
  return days === null || days >= routine.everyDays;
}

/** Past its nudge (not just due today). */
export function isOverdue(routine: Pick<Routine, "everyDays" | "lastDoneOn">, todayKey: string): boolean {
  if (routine.everyDays === null) return false;
  const days = daysSince(routine.lastDoneOn, todayKey);
  return days === null || days > routine.everyDays;
}

/** "Today" / "Yesterday" / "14 days ago" / "Never" */
export function describeSince(lastDoneOn: string | null, todayKey: string): string {
  const days = daysSince(lastDoneOn, todayKey);
  if (days === null) return "Never";
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

/** Average gap in days between the given logs (latest first), or null with fewer than two. */
export function averageInterval(doneOns: string[]): number | null {
  const logs = doneOns.slice(0, 6);
  if (logs.length < 2) return null;
  return Math.round(daysBetween(logs[logs.length - 1], logs[0]) / (logs.length - 1));
}

/** "every 14 d" / "usually every ~9 d" / null */
export function describeRhythm(routine: Pick<Routine, "everyDays" | "recent">): string | null {
  if (routine.everyDays !== null) return `every ${routine.everyDays} d`;
  const average = averageInterval(routine.recent);
  return average ? `usually every ~${average} d` : null;
}

/** Due first, then longest ago (never done counts as longest). */
export function compareRoutines(todayKey: string) {
  return (a: Routine, b: Routine) => {
    const due = Number(isDue(b, todayKey)) - Number(isDue(a, todayKey));
    if (due !== 0) return due;
    const days = (r: Routine) => daysSince(r.lastDoneOn, todayKey) ?? Number.POSITIVE_INFINITY;
    return days(b) - days(a) || a.name.localeCompare(b.name);
  };
}
