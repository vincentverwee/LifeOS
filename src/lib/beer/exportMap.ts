// Pure maths for the Beer map image (/beer/map/export).

import { monthTitle } from "@/lib/beer/insights";
import { pintsIn, type BeerVisit } from "@/lib/beer/stats";
import { plural } from "@/lib/format";

/** Pints at one pub in one calendar month ("YYYY-MM"). */
export type PubMonth = { pubId: string; month: string; pints: number };

/** Pints per pub per month; beers without a pub and food (0 pints) are left out. */
export function pubMonths(visits: BeerVisit[]): PubMonth[] {
  const rows = new Map<string, PubMonth>();
  for (const v of visits) {
    const pints = pintsIn(v);
    if (!v.pubId || pints === 0) continue;
    const month = v.date.slice(0, 7);
    const key = `${v.pubId} ${month}`;
    const row = rows.get(key);
    if (row) row.pints += pints;
    else rows.set(key, { pubId: v.pubId, month, pints });
  }
  return [...rows.values()];
}

/** The months with a beer, newest first. */
export function monthsOf(rows: PubMonth[]): string[] {
  return [...new Set(rows.map((r) => r.month))].sort().reverse();
}

/** Pints per pub in one month, or in all of them (null). */
export function pintsByPub(rows: PubMonth[], month: string | null): Map<string, number> {
  const pints = new Map<string, number>();
  for (const r of rows) {
    if (month === null || r.month === month) pints.set(r.pubId, (pints.get(r.pubId) ?? 0) + r.pints);
  }
  return pints;
}

/** "December 2026" */
export function monthName(month: string): string {
  return monthTitle.format(new Date(`${month}-01T00:00:00Z`));
}

/** "Pints 2026", "Pints 2026–2027" or "Pints · December 2026". `months` as from monthsOf. */
export function defaultHeadline(months: string[], month: string | null): string {
  if (month) return `Pints · ${monthName(month)}`;
  if (months.length === 0) return "Pints";
  const last = months[0].slice(0, 4);
  const first = months[months.length - 1].slice(0, 4);
  return first === last ? `Pints ${last}` : `Pints ${first}–${last}`;
}

/** "23 pubs · 87 pints" for the pubs in the picture. */
export function statsLine(pubIds: string[], pints: Map<string, number>): string {
  const total = pubIds.reduce((sum, id) => sum + (pints.get(id) ?? 0), 0);
  return `${plural(pubIds.length, "pub", "pubs")} · ${plural(total, "pint", "pints")}`;
}
