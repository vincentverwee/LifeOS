import "server-only";
import { prisma } from "@/lib/prisma";
import { dayKey } from "@/lib/format";
import { compareRoutines, type Routine } from "@/lib/reminders/routines";
import { INSIGHT_DAYS, type RoutineLogs } from "@/lib/reminders/insights";
import { addDays } from "@/lib/reminders/schedule";

const RECENT = 6;

function toRoutine(row: {
  id: string;
  name: string;
  everyDays: number | null;
  source: string | null;
  logs: { doneOn: Date }[];
}): Routine {
  const recent = row.logs.map((l) => dayKey(l.doneOn));
  return { id: row.id, name: row.name, everyDays: row.everyDays, source: row.source, lastDoneOn: recent[0] ?? null, recent };
}

/** Every Last done item, due first then longest ago. */
export async function getRoutines(todayKey: string): Promise<Routine[]> {
  // The newest RECENT logs per item are picked in SQL: a nested `take` isn't pushed into
  // the query by Prisma, so it would load every log ever (category-linked items have many).
  const [rows, recent] = await Promise.all([
    prisma.routine.findMany({ select: { id: true, name: true, everyDays: true, source: true } }),
    prisma.$queryRaw<{ routineId: string; day: string }[]>`
      SELECT "routineId", to_char("doneOn", 'YYYY-MM-DD') AS day FROM (
        SELECT "routineId", "doneOn", row_number() OVER (PARTITION BY "routineId" ORDER BY "doneOn" DESC) AS n
        FROM "RoutineLog"
      ) logs WHERE n <= ${RECENT} ORDER BY "doneOn" DESC`,
  ]);
  const logs = new Map<string, { doneOn: Date }[]>();
  for (const r of recent) {
    const list = logs.get(r.routineId) ?? [];
    list.push({ doneOn: new Date(`${r.day}T00:00:00Z`) });
    logs.set(r.routineId, list);
  }
  return rows.map((row) => toRoutine({ ...row, logs: logs.get(row.id) ?? [] })).sort(compareRoutines(todayKey));
}

export type RoutineDetail = Routine & { logs: { id: string; doneOn: string }[] };

export async function getRoutine(id: string): Promise<RoutineDetail | null> {
  const row = await prisma.routine.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      everyDays: true,
      source: true,
      logs: { orderBy: { doneOn: "desc" }, take: 20, select: { id: true, doneOn: true } },
    },
  });
  if (!row) return null;
  return { ...toRoutine(row), logs: row.logs.map((l) => ({ id: l.id, doneOn: dayKey(l.doneOn) })) };
}

export type RoutineHistoryEntry = { id: string; name: string; doneOn: string };

/** Latest logs across all items, for the Timeline. */
export async function getRoutineHistory(limit: number): Promise<RoutineHistoryEntry[]> {
  const rows = await prisma.routineLog.findMany({
    orderBy: [{ doneOn: "desc" }, { createdAt: "desc" }],
    take: limit,
    select: { id: true, doneOn: true, routine: { select: { name: true } } },
  });
  return rows.map((r) => ({ id: r.id, name: r.routine.name, doneOn: dayKey(r.doneOn) }));
}

/** Every item with its logs of the last INSIGHT_DAYS days (oldest first), for Insights. */
export async function getRoutineLogs(todayKey: string): Promise<RoutineLogs[]> {
  const since = new Date(`${addDays(todayKey, -INSIGHT_DAYS)}T00:00:00Z`);
  const rows = await prisma.routine.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      everyDays: true,
      logs: { where: { doneOn: { gte: since } }, orderBy: { doneOn: "asc" }, select: { doneOn: true } },
    },
  });
  return rows.map(({ logs, ...row }) => ({ ...row, doneOns: logs.map((l) => dayKey(l.doneOn)) }));
}
