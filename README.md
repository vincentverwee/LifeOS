# LifeOS

**A personal, phone-first life dashboard: money, study, training, people, travel and the small things, all in one installable web app.**

![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Prisma 7](https://img.shields.io/badge/Prisma-7-2d3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/tests-Vitest-6e9f18?logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/deploy-Vercel-black?logo=vercel)

| Home | Budget insights | Van trips | 303 synth |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/home.png" alt="Home: photo hero and live section tiles" width="200"> | <img src="docs/screenshots/insights.png" alt="Budget insights: spending this month vs a typical month, by category" width="200"> | <img src="docs/screenshots/waypoint-map.png" alt="Waypoint: van routes across Ireland, France and Spain" width="200"> | <img src="docs/screenshots/acid.png" alt="303 pattern editor: 16-step grid and synth knobs" width="200"> |

<details>
<summary><b>More screens</b></summary>
<br>

| Budget | Weekly review | Lessons | Workouts |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/budget.png" alt="Budget: left to spend today and pace vs other months" width="200"> | <img src="docs/screenshots/review.png" alt="Weekly review card for study hours" width="200"> | <img src="docs/screenshots/lessons.png" alt="Lessons: hours today and upcoming exams" width="200"> | <img src="docs/screenshots/workouts.png" alt="Workouts: weekly goal and latest sessions" width="200"> |
| **People** | **Sheep** | **Crates** | **Diary** |
| <img src="docs/screenshots/people.png" alt="People: birthdays coming up and contacts" width="200"> | <img src="docs/screenshots/sheep.png" alt="Sheep field guide with breed of the day" width="200"> | <img src="docs/screenshots/crates.png" alt="Crates: record crates and recent tracks" width="200"> | <img src="docs/screenshots/diary.png" alt="Diary: today's bits and the sleep dial with mood and energy" width="200"> |

</details>

<sub>Shown in dark mode. All data in the screenshots is made up by <code>prisma/seed-demo.ts</code>.</sub>

## What it is

LifeOS started as a replacement for a pile of budgeting spreadsheets and grew into the app I open every day. It is a single-user Progressive Web App: it installs on a phone's home screen, works offline for the thing you do most (logging an expense), and sends push notifications (a morning digest with the weather, study and training goals, a Sunday review).

It has 13 sections, each with its own mascot. They share one design system, one database and one passcode. The same codebase runs a second, fully separate copy for someone else, with its own theme, database and data.

## Features

| Section | What it does |
| --- | --- |
| **Home** | A photo hero for the time of day, then one live tile per section. Each mascot's mood (happy, sleepy, worried) comes from that section's data. Swipe left for a quick section rail. |
| **Budget** | Monthly budgets and trips. "Left today", pace against last month and a typical month, categories, balances, and subscriptions that you log or skip with one tap. Expenses can be entered offline. |
| **Beer** | Built on Budget's expenses: pints and litres per month, pubs (nearby OpenStreetMap pubs or typed in), price per pint, a pub map. |
| **Lessons** | Study tracker per semester: a timer or hand-logged hours per course, a weekly lesson grid, exams, a plan calendar, and pace compared with earlier semesters by counting down to the last exam. |
| **Workouts** | Live sessions from templates (rest timers, last time's numbers), a weekly goal with streaks, records, pace, body weight. |
| **Reminders** | One-off and repeating to-dos, plus "last done" items (how long since…) that nudge when overdue, with a year calendar. |
| **People** | Contact book: birthdays, things to remember, notes, gift ideas, a "who knows who" web, and catch-up nudges. |
| **Diary** | Small bits through the day, and a check-in: a 24-hour sleep dial (drag bedtime and alarm, like iOS's sleep schedule), a mood face and an energy level. **On this day** shows the same date in earlier years, built from every other section. |
| **Wardrobe** | Clothes with photos (iPhone cut-outs stay see-through), outfits, cost per wear, and a wash basket split into loads. |
| **Recipes** | Your own cookbook, a Tinder-style deck of new recipes, and "what can I make with what's in the fridge". |
| **Waypoint** | A road-trip journal for van travel: routes on a map, stats, a sticker wall and image exports. |
| **Investments** | Hand-logged ETF trades with daily prices, average-cost gains, savings accounts, and everything compared with Belgian inflation. |
| **Sheep** | A field guide to 100+ breeds with an identification key that picks the next most useful question, a spaced-repetition quiz, and the sheep year month by month. |
| **Crates** | A DJ's record crates, vinyl collection and wantlist (Discogs), set lists with BPM/key clash warnings, and a Web Audio **TB-303 synth** with ear training. |
| **Weekly review** | Full-screen story cards for the week, each told by its section's mascot, ending with your win of the week. |

## Engineering highlights

- **Offline-first expense entry.** A service worker (`public/sw.js`) keeps the entry page and its chunks cached. Expenses saved offline queue in `localStorage` (`src/lib/offline/outbox.ts`) under a client-generated UUID that becomes the row's primary key, so retries can never create duplicates.
- **A push scheduler without a long-running server.** An external cron calls one endpoint every 15 minutes. `src/lib/push/schedule.ts` checks each device in its own time zone against per-kind windows, and claims a `PushSent` key before sending. Two schedulers can fire at once without sending anything twice, and failed sends un-claim and retry.
- **Pure, tested domain logic.** Date maths, budget pace, study comparisons, streaks, average-cost investing, inflation adjustment, birthday edge cases (29 February), the breed identification key and spaced repetition are all pure modules in `src/lib`, covered by 41 Vitest suites. Pages and server actions stay thin.
- **Defence in depth for a single-user app.** A passcode with throttling and a signed cookie checked in the proxy (`src/proxy.ts`); `requireAuth()` at the top of every server action, because the proxy doesn't cover direct action POSTs; Supabase's public API locked out with RLS plus revoked grants; the database's own CHECK constraints (`prisma/checks.ts`); uploaded photos verified by magic bytes (`src/lib/images/upload.ts`).
- **Performance on a free tier.** Functions are pinned to London next to the database (`vercel.json`). Route geometry for overview maps is pre-simplified and stored separately, which cut ~8.5 MB to ~0.5 MB (`src/lib/waypoint/simplify.ts`). Chart libraries load lazily, and external APIs are never called while rendering, only from cron or explicit taps.
- **Real-time audio in the browser.** The 303 (`src/components/crates/useAcidSynth.ts`) is a mono oscillator into a resonant low-pass filter with an envelope and drive. It runs on a 25 ms lookahead scheduler with slides, accents and pattern switching on the bar.
- **One repo, several deployments.** Theme, mascots and icons are chosen at build time (`NEXT_PUBLIC_THEME`). `npm run db:check` (`prisma/check-drift.ts`) confirms every database matches the schema. A weekly GitHub Action dumps each database, **restores it into a throwaway Postgres to prove the backup works**, then encrypts it and commits it to a private repo.

## Architecture

```mermaid
flowchart LR
  phone["Phone (PWA)<br/>service worker + offline outbox"] -->|HTTPS| vercel["Next.js on Vercel (lhr1)<br/>server components + server actions"]
  vercel -->|Prisma 7 + pg| db[("Supabase Postgres<br/>RLS on, API locked out")]
  cron["cron-job.org<br/>(GitHub Actions as backup)"] -->|every 15 min| api["/api/push/cron"]
  api --> vercel
  api -->|Web Push| phone
  vercel -.-> ext["Yahoo / EODHD prices · Eurostat HICP<br/>Open-Meteo · Spoonacular · Discogs · OSRM"]
  backup["GitHub Actions<br/>weekly pg_dump + restore test"] --> db
```

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, server components and server actions) |
| Language | TypeScript |
| Styling | Tailwind CSS v4, own design tokens (light/dark, two themes) |
| Data | Prisma 7 with driver adapters, Supabase Postgres, 76 models |
| Charts and maps | Recharts (lazy-loaded), MapLibre GL |
| Platform | PWA with a service worker, Web Push (VAPID), Web Audio |
| Tests | Vitest |
| Hosting and ops | Vercel, cron-job.org, GitHub Actions (push backup, encrypted backups) |

## Running it yourself

```bash
npm install            # also generates the Prisma client
cp .env.example .env   # then fill it in, see below
npm run dev            # http://localhost:3000
```

### `.env`

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Supabase **pooled** connection (port 6543, ends in `?pgbouncer=true`). Used by the app. |
| `DIRECT_URL` | Supabase **direct** connection (port 5432). Only used by the database commands below. |
| `APP_PASSWORD` | The passcode, 4–8 digits. Without it the lock is off in development and the whole site is locked in production. |
| `AUTH_SECRET` | Any long random string (`openssl rand -base64 32`). Changing it logs every device out. |
| `CRON_SECRET` | Any long random string. The scheduler sends it to `/api/push/cron`. Use a different one per copy. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | Optional, push notifications (`npx web-push generate-vapid-keys`). |
| `NEXT_PUBLIC_THEME` | Optional. Empty = green with a sheep, `cat` = pink with a cat. Read at build time. |
| `SPOONACULAR_API_KEY` | Optional, the recipe deck and fridge search. |
| `EODHD_API_KEY` | Optional, fallback price source for Investments. |
| `DISCOGS_TOKEN` | Optional, record and track look-up in Crates. |
| `PARTNER_URL` / `PARTNER_NAME` / `PARTNER_SECRET` | Optional, links two copies ("partner is studying" pushes). |
| `CAT_DIRECT_URL` | Optional, a second copy's direct connection, only read by `npm run db:check`. |

### Database

On a new, empty Supabase project:

```bash
npm run db:push                 # create the tables
npx tsx prisma/apply-checks.ts  # lock out Supabase's public API + add CHECK constraints
npm run db:seed                 # optional: starter budget categories
npm run db:check                # optional: confirm the database matches the schema
```

Run `db:push` and `apply-checks.ts` again whenever `prisma/schema.prisma`, `prisma/checks.ts` or `prisma/apply-checks.ts` changes. The `prisma/import-*` and other one-off scripts are for my own data only.

### Try it with demo data

`prisma/seed-demo.ts` fills an **empty local** database with made-up data (budget months, a semester, workouts, people, diary, crates, and three van trips whose routes it fetches once from the public OSRM server). It refuses to run unless `DATABASE_URL` points at `localhost`, so it can't touch a real copy.

```bash
docker run -d --name lifeos-demo -e POSTGRES_PASSWORD=demo -p 5433:5432 postgres:17
# in .env: DATABASE_URL and DIRECT_URL = postgresql://postgres:demo@localhost:5433/postgres, no APP_PASSWORD
npm run db:push && npx tsx prisma/seed-demo.ts && npm run dev
```

### Deploying

Import the repo in Vercel and set the variables above. Every push to `main` deploys. Functions run in London (`vercel.json`), so a Supabase project in **eu-west-2** is the fastest.

### Scheduled jobs

- **Push notifications**: cron-job.org calls `GET <site>/api/push/cron` with `Authorization: Bearer <CRON_SECRET>` every 15 minutes. `.github/workflows/push-cron.yml` does the same as a backup (secrets `LIFEOS_URL` / `LIFEOS_CRON_SECRET`, and `CAT_URL` / `CAT_CRON_SECRET` for a second copy).
- **Backups**: `.github/workflows/backup.yml` runs every Sunday: `pg_dump`, a restore test, `gpg` encryption, and a commit to a separate private repo. Secrets: `BACKUP_REPO`, `BACKUP_DEPLOY_KEY`, `BACKUP_PASSPHRASE`, `OWN_DATABASE_URL`, `CAT_DATABASE_URL`. To restore: `gpg -d own/<date>.sql.gz.gpg | gunzip > restore.sql`, `psql "<empty DIRECT_URL>" -f restore.sql`, then `npx tsx prisma/apply-checks.ts`.

### A second copy for someone else

Any number of independent copies can run from this repo, each with its own Vercel project, Supabase project, passcode and theme. Code changes reach every copy on the next push, but **database changes don't**: run `db:push` and `apply-checks.ts` against each copy's database, then `npm run db:check` to confirm they match.

### Scripts

- `npm run dev` / `build` / `start`: develop, build (also type-checks), serve
- `npm run lint`: ESLint
- `npm test` / `npm run test:watch`: the Vitest suites in `src/lib`
- `npm run db:push` / `db:check` / `db:studio` / `db:seed`: schema, drift check, data browser, starter categories

Detailed developer notes on how everything fits together are in [CLAUDE.md](CLAUDE.md).
