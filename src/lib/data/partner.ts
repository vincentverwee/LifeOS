import "server-only";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push/send";
import { parseWantlist, type PartnerVinyl, type PartnerWish } from "@/lib/people/wantlist";
import type { PushKind, PushPayload } from "@/lib/push/kinds";

// The other deployment (the cat site from the user's, and back). Off unless all three are set.
function partner() {
  const url = process.env.PARTNER_URL;
  const secret = process.env.PARTNER_SECRET;
  const name = process.env.PARTNER_NAME;
  return url && secret && name ? { url: url.replace(/\/$/, ""), secret, name } : null;
}

export function partnerName(): string | null {
  return partner()?.name ?? null;
}

/** For the /api/partner routes, outside the passcode proxy: the shared secret is the only gate. */
export function partnerAuthorized(request: Request): boolean {
  const secret = process.env.PARTNER_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return !!secret && given.length === expected.length && timingSafeEqual(given, expected);
}

export type PartnerStudy = { name: string; startedAt: string; courses: string[] };

/** The partner's running study timer, or null (not studying, off, or their site didn't answer in 2 s). */
export async function getPartnerStudy(): Promise<PartnerStudy | null> {
  const p = partner();
  if (!p) return null;
  try {
    const res = await fetch(`${p.url}/api/partner/study`, {
      headers: { Authorization: `Bearer ${p.secret}` },
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { studying?: boolean; startedAt?: unknown; courses?: unknown };
    if (!data.studying || typeof data.startedAt !== "string" || !Array.isArray(data.courses)) return null;
    return { name: p.name, startedAt: data.startedAt, courses: data.courses.filter((c): c is string => typeof c === "string") };
  } catch {
    return null;
  }
}

/** Tells the partner's site this timer started, so it can push to their phone. */
export async function notifyPartnerStudying(startedAt: Date, courses: string[]): Promise<void> {
  const p = partner();
  if (!p) return;
  try {
    const res = await fetch(`${p.url}/api/partner/study`, {
      method: "POST",
      headers: { Authorization: `Bearer ${p.secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ startedAt: startedAt.toISOString(), courses }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("[partner] notify failed", res.status);
  } catch (error) {
    console.error("[partner] notify failed", error);
  }
}

export type PartnerWantlist = { name: string; wishes: PartnerWish[]; vinyls: PartnerVinyl[] };

/** The partner's gift wantlist + vinyl wantlist; null when off or their site didn't answer in 3 s. */
export async function getPartnerWantlist(): Promise<PartnerWantlist | null> {
  const p = partner();
  if (!p) return null;
  try {
    const res = await fetch(`${p.url}/api/partner/wantlist`, {
      headers: { Authorization: `Bearer ${p.secret}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const parsed = parseWantlist(await res.json());
    return parsed && { name: p.name, ...parsed };
  } catch {
    return null;
  }
}

/** Tells the partner's site something new is on this wantlist (`id` makes a retry a no-op there). */
export async function notifyPartnerWish(id: string, title: string): Promise<void> {
  const p = partner();
  if (!p) return;
  try {
    const res = await fetch(`${p.url}/api/partner/wantlist`, {
      method: "POST",
      headers: { Authorization: `Bearer ${p.secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, title }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("[partner] wish notify failed", res.status);
  } catch (error) {
    console.error("[partner] wish notify failed", error);
  }
}

/** Pushes to every device here with `kind` on, once per `event` (claimed in PushSent first, like the scheduler). */
export async function pushPartnerKind(kind: PushKind, event: string, payload: PushPayload) {
  const subs = await prisma.pushSubscription.findMany({ where: { kinds: { has: kind } } });
  const sent: string[] = [];
  for (const sub of subs) {
    const key = `${sub.id}:${kind}:${event}`;
    try {
      await prisma.pushSent.create({ data: { key } });
    } catch {
      continue;
    }
    if (await sendPush(sub, payload)) sent.push(key);
    else await prisma.pushSent.deleteMany({ where: { key } });
  }
  return { devices: subs.length, sent };
}
