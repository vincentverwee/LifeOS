// Pure: the breed quiz's spaced repetition (Leitner boxes). A right answer moves a breed up a box and
// asks it again later; a wrong one drops it to box 0, asked again today. Box 3+ counts as "known".
import { addDays } from "@/lib/reminders/schedule";
import { BREEDS } from "./breeds";
import type { Trait } from "./identify";
import { TRAITS } from "./traits";

/** Days until a breed in each box is asked again. */
export const BOX_DAYS = [0, 1, 3, 7, 14, 30];
export const KNOWN_BOX = 3;
/** New breeds brought into the quiz per day, so 86 never all land at once. */
export const NEW_PER_DAY = 5;

export type QuizCard = { breed: string; box: number; dueOn: string; firstOn: string };

/** A card's box and next day after an answer on `todayKey`. */
export function afterAnswer(box: number, right: boolean, todayKey: string): { box: number; dueOn: string } {
  const next = right ? Math.min(box + 1, BOX_DAYS.length - 1) : 0;
  return { box: next, dueOn: addDays(todayKey, BOX_DAYS[next]) };
}

/** Today's quiz: due breeds (longest waiting first), then new ones up to what's left of today's new allowance. */
export function quizQueue(slugs: string[], cards: QuizCard[], todayKey: string): string[] {
  const asked = new Set(cards.map((c) => c.breed));
  const due = cards
    .filter((c) => c.dueOn <= todayKey)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.breed.localeCompare(b.breed))
    .map((c) => c.breed);
  const newToday = cards.filter((c) => c.firstOn === todayKey).length;
  const fresh = slugs.filter((s) => !asked.has(s)).slice(0, Math.max(0, NEW_PER_DAY - newToday));
  return [...due, ...fresh];
}

export const knownCount = (cards: QuizCard[]) => cards.filter((c) => c.box >= KNOWN_BOX).length;

/** How many of the identifier's traits two breeds share a value on (0–8). */
function likeness(a: string, b: string): number {
  return (Object.keys(TRAITS[a]) as Trait[]).filter((t) => (TRAITS[a][t] as string[]).some((v) => (TRAITS[b][t] as string[]).includes(v))).length;
}

/** A small stable hash, so a question's options don't reshuffle on re-render. */
function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * Four answers for one question: the breed and three look-alikes (picked from the 12 breeds most like it,
 * so it isn't a giveaway), in an order fixed by `seed`.
 */
export function optionsFor(slug: string, seed: number): string[] {
  const near = BREEDS.map((b) => b.slug)
    .filter((s) => s !== slug)
    .sort((x, y) => likeness(slug, y) - likeness(slug, x) || x.localeCompare(y))
    .slice(0, 12)
    .sort((x, y) => hash(`${seed}:${x}`) - hash(`${seed}:${y}`))
    .slice(0, 3);
  return [slug, ...near].sort((x, y) => hash(`${seed}/${x}`) - hash(`${seed}/${y}`));
}
