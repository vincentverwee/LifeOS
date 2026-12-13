import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { calculateTripRoute } from "../src/lib/waypoint/routing/osrm";
import { overviewOf } from "../src/lib/waypoint/simplify";

// Fake data for screenshots and trying the app: `npx tsx prisma/seed-demo.ts`.
// Only runs on a local, empty database, so it can never touch a real copy.
const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error("seed-demo only runs against a local database (DATABASE_URL on localhost).");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg(new Pool({ connectionString: url })) });

// Deterministic "random" so every run looks the same.
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
const round = (n: number, step = 0.1) => Math.round(n / step) * step;

const now = new Date();
const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
const day = (offset: number) => new Date(today.getTime() + offset * 86_400_000);
const monthStart = (back: number) => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - back, 1));

async function budget() {
  const cats = [
    { name: "Groceries", color: "blue" },
    { name: "Pub", color: "orange", pintPrice: 6.5 },
    { name: "Eating out", color: "yellow" },
    { name: "Activities", color: "magenta" },
    { name: "Transport", color: "violet" },
    { name: "Subscriptions", color: "aqua" },
    { name: "Extra", color: "red" },
  ];
  const ids: Record<string, string> = {};
  for (const [i, c] of cats.entries()) {
    ids[c.name] = (await prisma.category.create({ data: { ...c, sortOrder: i * 10 } })).id;
  }
  const pubs = await Promise.all(
    ["The Crane Bar", "Tigh Neachtain", "De Kroon"].map((name) => prisma.pub.create({ data: { name } })),
  );

  for (let back = 3; back >= 0; back--) {
    const start = monthStart(back);
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
    const cycle = await prisma.budgetCycle.create({
      data: {
        name: start.toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" }),
        startDate: start,
        endDate: end,
        startingBudget: 900,
        bank: 1840 - back * 60,
        tricount: 23.4,
        cash: 35,
        rent: 450,
        rentDay: 1,
        label: "Galway",
      },
    });
    const last = back === 0 ? today : end;
    const expenses = [];
    for (let d = new Date(start); d <= last; d = new Date(d.getTime() + 86_400_000)) {
      const weekend = [0, 5, 6].includes(d.getUTCDay());
      if (rand() < 0.55) expenses.push({ categoryId: ids.Groceries, amount: round(8 + rand() * 30, 0.01), note: pick(["Aldi", "Tesco", "Lidl", "Market"]) });
      if (rand() < 0.25) expenses.push({ categoryId: ids.Transport, amount: 2.4, note: "Bus" });
      if (weekend && rand() < 0.6) {
        const pints = 1 + Math.floor(rand() * 3);
        expenses.push({ categoryId: ids.Pub, amount: pints * 6.5, pints, pubId: pick(pubs).id });
      }
      if (weekend && rand() < 0.3) expenses.push({ categoryId: ids["Eating out"], amount: round(14 + rand() * 20, 0.5), note: pick(["Ramen", "Pizza", "Burrito"]) });
      if (rand() < 0.06) expenses.push({ categoryId: ids.Activities, amount: round(10 + rand() * 25, 1), note: pick(["Cinema", "Climbing", "Museum"]) });
      for (const e of expenses.splice(0)) await prisma.expense.create({ data: { ...e, date: d, cycleId: cycle.id } });
    }
  }

  await prisma.subscription.createMany({
    data: [
      { name: "Spotify", amount: 10.99, categoryId: ids.Subscriptions, repeat: "monthly", anchorDay: today.getUTCDate(), nextDueOn: today },
      { name: "Phone", amount: 15, categoryId: ids.Subscriptions, repeat: "monthly", anchorDay: 20, nextDueOn: day(9) },
    ],
  });
}

async function lessons() {
  const mondayBack = ((today.getUTCDay() + 6) % 7) + 7 * 11;
  const start = day(-mondayBack);
  const period = await prisma.studyPeriod.create({
    data: { name: "Semester 1", startDate: start, blokStart: day(-mondayBack + 84), endDate: day(-mondayBack + 119), goalHours: 6 },
  });
  const courses = await Promise.all(
    [
      ["Statistics", "blue"],
      ["Microeconomics", "orange"],
      ["Marketing", "green"],
      ["Accounting", "violet"],
    ].map(([name, color], i) => prisma.studyCourse.create({ data: { periodId: period.id, name, color, sortOrder: i, hasWc: i < 2 } })),
  );
  for (let d = start; d <= today; d = new Date(d.getTime() + 86_400_000)) {
    if (d.getUTCDay() === 0 && rand() < 0.7) continue;
    const n = 1 + Math.floor(rand() * 2);
    for (let i = 0; i < n; i++) {
      await prisma.studyEntry.create({ data: { periodId: period.id, courseId: pick(courses).id, date: d, hours: round(0.75 + rand() * 2.5, 0.25) } });
    }
  }
  await prisma.studyExam.createMany({
    data: courses.map((c, i) => ({ courseId: c.id, date: day(-mondayBack + 98 + i * 5), kind: "exam" })),
  });
}

async function workouts() {
  const acts = await Promise.all(
    [
      ["Running", "cardio", "blue"],
      ["Cycling", "cardio", "green"],
      ["Climbing", "sport", "orange"],
      ["Home workout", "bodyweight", "violet"],
    ].map(([name, kind, color], i) => prisma.workoutActivity.create({ data: { name, kind, color, sortOrder: i } })),
  );
  await prisma.workoutGoal.create({ data: { perWeek: 3 } });
  for (let back = 40; back >= 0; back--) {
    if (rand() > 0.4) continue;
    const act = pick(acts);
    const date = day(-back);
    const durationMin = 25 + Math.floor(rand() * 50);
    const distanceKm = act.name === "Running" ? round(4 + rand() * 6) : act.name === "Cycling" ? round(15 + rand() * 25) : null;
    const startedAt = new Date(date.getTime() + 17 * 3_600_000);
    await prisma.workout.create({
      data: {
        activityId: act.id, date, startedAt, endedAt: new Date(startedAt.getTime() + durationMin * 60_000),
        durationMin, distanceKm, effort: 2 + Math.floor(rand() * 3), feel: 3 + Math.floor(rand() * 3),
        place: act.name === "Climbing" ? "Climbing wall" : "Salthill",
      },
    });
  }
  for (let back = 56; back >= 0; back -= 4) {
    await prisma.bodyWeight.create({ data: { date: day(-back), kg: round(74.5 - (56 - back) * 0.02 + rand() * 0.6) } });
  }
}

async function life() {
  await prisma.reminder.createMany({
    data: [
      { title: "Book dentist", repeat: "once", dueOn: today },
      { title: "Water the plants", repeat: "weekly", dueOn: today, weekdays: [today.getUTCDay()] },
      { title: "Pay rent", repeat: "monthly", dueOn: monthStart(-1), anchorDay: 1 },
      { title: "Renew passport", repeat: "once" },
    ],
  });
  for (const [name, everyDays, gaps] of [
    ["Wash the sheets", 14, [3, 17, 31]],
    ["Call grandma", 10, [12, 25]],
    ["Clean the fridge", 30, [8, 40]],
  ] as const) {
    const r = await prisma.routine.create({ data: { name, everyDays } });
    await prisma.routineLog.createMany({ data: gaps.map((g) => ({ routineId: r.id, doneOn: day(-g) })) });
  }

  const soon = (offset: number) => day(offset);
  for (const p of [
    { name: "Emma", groupName: "Friends", birth: soon(4), seeEveryDays: 21, last: 26 },
    { name: "Liam", groupName: "Friends", birth: soon(19), seeEveryDays: 30, last: 5 },
    { name: "Mum", groupName: "Family", birth: soon(80), seeEveryDays: 7, last: 2 },
    { name: "Sofia", groupName: "Uni", birth: soon(150), last: 12 },
    { name: "Noah", groupName: "Uni", birth: soon(220), last: 40 },
  ]) {
    const person = await prisma.person.create({
      data: {
        name: p.name, groupName: p.groupName, birthMonth: p.birth.getUTCMonth() + 1, birthDay: p.birth.getUTCDate(),
        birthYear: 1998 + Math.floor(rand() * 4), seeEveryDays: p.seeEveryDays, trackContact: true,
      },
    });
    await prisma.personSeen.create({ data: { personId: person.id, seenOn: day(-p.last), kind: "seen" } });
  }

  const bits = [
    "Long walk on the prom, windy but sunny",
    "Finally understood confidence intervals",
    "Pub quiz: second place!",
    "Made a big pot of curry for the week",
    "Rainy day, stayed in and read",
    "Coffee with Emma",
    "New personal best on the 5 k",
    "Saw a flock of Texels on the way home",
  ];
  for (let back = 14; back >= 0; back--) {
    if (back > 0 && rand() < 0.3) continue; // today always has a day, so /diary shows the dial
    // Sleep dial: bedtime 22:45–23:40, wake 7:00–7:55 (minutes after midnight, 5-min steps).
    const bedtime = 1365 + 5 * Math.floor(rand() * 12);
    const wakeTime = 420 + 5 * Math.floor(rand() * 12);
    await prisma.diaryEntry.create({
      data: {
        date: day(-back),
        text: `${pick(bits)}\n${pick(bits)}`,
        mood: 3 + Math.floor(rand() * 3),
        bedtime,
        wakeTime,
        sleepHours: (1440 - bedtime + wakeTime) / 60,
        energy: 2 + Math.floor(rand() * 4),
      },
    });
  }

  await prisma.breedSighting.createMany({
    data: [
      { breed: "texel", seenOn: day(-3), place: "Connemara" },
      { breed: "beltex", seenOn: day(-20), place: "Flanders" },
      { breed: "vlaams-schaap", seenOn: day(-45) },
      { breed: "drents-heideschaap", seenOn: day(-90), place: "Drenthe" },
    ],
  });
}

async function crates() {
  const tracks = await Promise.all(
    [
      ["Bassline Theory", "Night Bus", 124, "8A", 3],
      ["Mira Kole", "Low Tide", 122, "9A", 2],
      ["Static Fields", "Copper Wire", 126, "8B", 4],
      ["Oona Vale", "Glasshouse", 124, "7A", 3],
      ["Pulse Unit", "303 Sunrise", 128, "8A", 5],
      ["The Lantern Club", "Harbour Lights", 120, "10A", 2],
      ["Kassi", "Breaker", 130, "9B", 5],
      ["Field Notes", "Afterglow", 118, "11A", 1],
    ].map(([artist, title, bpm, musicalKey, energy]) =>
      prisma.crateTrack.create({ data: { artist: String(artist), title: String(title), bpm: Number(bpm), musicalKey: String(musicalKey), energy: Number(energy), genre: "House" } }),
    ),
  );
  const warm = await prisma.crate.create({ data: { name: "Warm-up", color: "aqua", sortOrder: 0 } });
  const peak = await prisma.crate.create({ data: { name: "Peak time", color: "red", sortOrder: 1 } });
  await prisma.crateItem.createMany({
    data: [
      ...[1, 3, 5, 7].map((i, position) => ({ crateId: warm.id, trackId: tracks[i].id, position })),
      ...[0, 2, 4, 6].map((i, position) => ({ crateId: peak.id, trackId: tracks[i].id, position })),
    ],
  });
}

async function waypoint() {
  const trips: { title: string; start: number; days: number; stops: [string, string, number, number][] }[] = [
    {
      title: "Wild Atlantic Way", start: -200, days: 9,
      stops: [
        ["Galway", "Ireland", 53.2707, -9.0568], ["Clifden", "Ireland", 53.4891, -10.0193], ["Westport", "Ireland", 53.8001, -9.5215],
        ["Donegal", "Ireland", 54.6538, -8.1096], ["Dingle", "Ireland", 52.1408, -10.2689],
      ],
    },
    {
      title: "Brittany and the Loire", start: -140, days: 12,
      stops: [
        ["Roscoff", "France", 48.7262, -3.9853], ["Quimper", "France", 47.9960, -4.1024], ["Nantes", "France", 47.2184, -1.5536],
        ["Tours", "France", 47.3941, 0.6848], ["Saint-Malo", "France", 48.6493, -2.0257],
      ],
    },
    {
      title: "Pyrenees to Porto", start: -80, days: 16,
      stops: [
        ["Bordeaux", "France", 44.8378, -0.5792], ["San Sebastián", "Spain", 43.3183, -1.9812], ["Picos de Europa", "Spain", 43.1952, -4.8577],
        ["Santiago de Compostela", "Spain", 42.8782, -8.5448], ["Porto", "Portugal", 41.1579, -8.6291],
      ],
    },
  ];
  for (const t of trips) {
    const points = t.stops.map(([, , latitude, longitude]) => ({ latitude, longitude, byPlane: false }));
    const route = await calculateTripRoute(points); // public OSRM; null = no line, the trip still shows
    await prisma.waypointTrip.create({
      data: {
        title: t.title, startDate: day(t.start), endDate: day(t.start + t.days), withVan: true,
        totalKm: route?.distanceKm ?? null,
        routeGeometry: route?.geometry ? (route.geometry as unknown as Prisma.InputJsonValue) : undefined,
        overviewGeometry: route?.geometry ? (overviewOf(route.geometry) as unknown as Prisma.InputJsonValue) : undefined,
        locations: {
          create: t.stops.map(([name, country, latitude, longitude], i) => ({
            name, country, city: name, latitude, longitude, visitOrder: i,
            arrivalDate: day(t.start + Math.round((i * t.days) / (t.stops.length - 1))),
          })),
        },
      },
    });
    console.log(t.title, route ? `${Math.round(route.distanceKm)} km` : "no route");
  }
}

async function main() {
  if ((await prisma.expense.count()) > 0) {
    console.error("This database already has expenses: seed-demo only fills an empty one.");
    process.exit(1);
  }
  await budget();
  await lessons();
  await workouts();
  await life();
  await crates();
  await waypoint();
  console.log("Demo data in.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
