// The CHECK constraints `prisma db push` can't express, shared by apply-checks.ts
// (adds them) and check-drift.ts (confirms they're there).
import type { Pool } from "pg";

export type Check = {
  /** Constraint name in Postgres. */
  name: string;
  table: string;
  /** The CHECK expression. */
  check: string;
  /** Columns listed for rows that would break it. */
  columns: string;
  /** What the report calls those rows. */
  label: string;
  /** Thrown when such rows exist (the constraint can't be added). */
  fix: string;
};

const PUSH_LOCATION_CHECK = `(
  ("latitude" IS NULL AND "longitude" IS NULL AND "placeLabel" IS NULL AND "locationSource" IS NULL)
  OR ("latitude" IS NOT NULL AND "longitude" IS NOT NULL
      AND "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180
      AND "placeLabel" IS NOT NULL AND "locationSource" IS NOT NULL AND "locationSource" IN ('gps', 'city'))
)`;

const WORKOUT_CHECK = `(
  ("endedAt" IS NULL OR ("durationMin" IS NOT NULL AND "endedAt" >= "startedAt"))
  AND ("durationMin" IS NULL OR "durationMin" BETWEEN 1 AND 1440)
  AND ("distanceKm" IS NULL OR "distanceKm" > 0)
  AND ("effort" IS NULL OR "effort" BETWEEN 1 AND 5)
  AND ("feel" IS NULL OR "feel" BETWEEN 1 AND 5)
)`;

const SUBSCRIPTION_CHECK = `(
  "amount" > 0 AND "anchorDay" BETWEEN 1 AND 31 AND "repeat" IN ('monthly', 'yearly')
  AND ("repeat" = 'yearly') = ("anchorMonth" IS NOT NULL)
  AND ("anchorMonth" IS NULL OR "anchorMonth" BETWEEN 1 AND 12)
)`;

// Every branch spells out IS NOT NULL: a CHECK that comes out NULL counts as passed,
// so "latitude set, longitude NULL" would otherwise slip through.
const PUB_LOCATION_CHECK = `(
  ("latitude" IS NULL AND "longitude" IS NULL)
  OR ("latitude" IS NOT NULL AND "longitude" IS NOT NULL
      AND "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180)
)`;

// No birthday at all, or month + day that exist together (29 Feb always may: the
// year is optional). Spelled out with IS NOT NULL, like PUB_LOCATION_CHECK.
const PERSON_BIRTHDAY_CHECK = `(
  ("birthMonth" IS NULL AND "birthDay" IS NULL AND "birthYear" IS NULL)
  OR ("birthMonth" IS NOT NULL AND "birthDay" IS NOT NULL
      AND "birthMonth" BETWEEN 1 AND 12
      AND "birthDay" BETWEEN 1 AND (CASE WHEN "birthMonth" = 2 THEN 29 WHEN "birthMonth" IN (4, 6, 9, 11) THEN 30 ELSE 31 END)
      AND ("birthYear" IS NULL OR "birthYear" BETWEEN 1900 AND 2100))
)`;

const GIFT_CHECK = `(
  "status" IN ('idea', 'bought', 'given')
  AND ("status" = 'given') = ("givenOn" IS NOT NULL)
  AND ("price" IS NULL OR "price" >= 0)
)`;

export const CHECKS: Check[] = [
  // Every expense belongs to exactly one month or one trip.
  {
    name: "expense_one_target",
    table: "Expense",
    check: `(("cycleId" IS NULL) <> ("tripId" IS NULL))`,
    columns: `id, "cycleId", "tripId"`,
    label: "Expenses without exactly one month or trip",
    fix: "Fix those expenses first.",
  },
  // A device's weather location is all set or all empty, with a known source.
  {
    name: "push_location",
    table: "PushSubscription",
    check: PUSH_LOCATION_CHECK,
    columns: "id",
    label: "Push devices with a half-set location",
    fix: "Fix those push devices first.",
  },
  // A subscription has a positive price and a valid monthly or yearly schedule.
  {
    name: "subscription_valid",
    table: "Subscription",
    check: SUBSCRIPTION_CHECK,
    columns: "id, name",
    label: "Subscriptions with an invalid schedule or amount",
    fix: "Fix those subscriptions first.",
  },
  // A pub has a full position or none.
  {
    name: "pub_location",
    table: "Pub",
    check: PUB_LOCATION_CHECK,
    columns: "id, name",
    label: "Pubs with a half-set location",
    fix: "Fix those pubs first.",
  },
  // A counted beer is 1–50 pints.
  {
    name: "expense_pints",
    table: "Expense",
    check: `("pints" IS NULL OR "pints" BETWEEN 1 AND 50)`,
    columns: "id, pints",
    label: "Expenses with an invalid pint count",
    fix: "Fix those pint counts first.",
  },
  // A beer's size is 50–2000 ml.
  {
    name: "expense_size",
    table: "Expense",
    check: `("sizeMl" IS NULL OR "sizeMl" BETWEEN 50 AND 2000)`,
    columns: "id, \"sizeMl\"",
    label: "Expenses with an invalid beer size",
    fix: "Fix those beer sizes first.",
  },
  // A birthday is a real day of the year.
  {
    name: "person_birthday",
    table: "Person",
    check: PERSON_BIRTHDAY_CHECK,
    columns: `id, name, "birthMonth", "birthDay", "birthYear"`,
    label: "People with an impossible birthday",
    fix: "Fix those birthdays first.",
  },
  // The "see them every" nudge is 1 day to 10 years.
  {
    name: "person_see_every",
    table: "Person",
    check: `("seeEveryDays" IS NULL OR "seeEveryDays" BETWEEN 1 AND 3650)`,
    columns: `id, name, "seeEveryDays"`,
    label: "People with an invalid catch-up nudge",
    fix: "Fix those nudges first.",
  },
  // A contact day is a visit or a message.
  {
    name: "person_contact_kind",
    table: "PersonSeen",
    check: `("kind" IN ('seen', 'message'))`,
    columns: `id, "personId", kind`,
    label: "Contact days of an unknown kind",
    fix: "Fix those contact days first.",
  },
  // A link joins two different people, stored once (smaller id first).
  {
    name: "person_link_pair",
    table: "PersonLink",
    check: `("aId" < "bId")`,
    columns: `id, "aId", "bId"`,
    label: "Person links stored the wrong way round or to themselves",
    fix: "Fix those links first.",
  },
  // A gift has a known status, a date exactly when given, and no negative price.
  {
    name: "gift_valid",
    table: "Gift",
    check: GIFT_CHECK,
    columns: "id, title, status",
    label: "Gifts with an invalid status, date or price",
    fix: "Fix those gifts first.",
  },
  // A wish on your wantlist has no negative price.
  {
    name: "wish_item",
    table: "WishItem",
    check: `("price" IS NULL OR "price" >= 0)`,
    columns: "id, title, price",
    label: "Wantlist items with a negative price",
    fix: "Fix those wantlist items first.",
  },
  // A clothing item is clean, in the wash or drying.
  {
    name: "clothing_status",
    table: "ClothingItem",
    check: `("status" IN ('clean', 'wash', 'drying'))`,
    columns: "id, name, status",
    label: "Clothing items with an unknown status",
    fix: "Fix those clothing statuses first.",
  },
  // A clothing item goes in the coloured or the white wash.
  {
    name: "clothing_wash_group",
    table: "ClothingItem",
    check: `("washGroup" IN ('coloured', 'white'))`,
    columns: `id, name, "washGroup"`,
    label: "Clothing items with an unknown wash group",
    fix: "Fix those wash groups first.",
  },
  // A clothing price is empty or not negative.
  {
    name: "clothing_price",
    table: "ClothingItem",
    check: `("price" IS NULL OR "price" >= 0)`,
    columns: "id, name, price",
    label: "Clothing items with a negative price",
    fix: "Fix those clothing prices first.",
  },
  // A course's final grade is empty or 0–20.
  {
    name: "study_course_grade",
    table: "StudyCourse",
    check: `("grade" IS NULL OR "grade" BETWEEN 0 AND 20)`,
    columns: "id, name, grade",
    label: "Study courses with a grade outside 0–20",
    fix: "Fix those course grades first.",
  },
  // A study plan item has a course or a note (or both); the note is 1–80 characters.
  {
    name: "study_plan",
    table: "StudyPlan",
    check: `(("courseId" IS NOT NULL OR "note" IS NOT NULL) AND ("note" IS NULL OR char_length(btrim("note")) BETWEEN 1 AND 80))`,
    columns: 'id, date, "courseId", note',
    label: "Study plan items with neither course nor note, or a note that's too long",
    fix: "Fix those study plan items first.",
  },
  // A diary day is ≤ 2000 characters (bits of ≤ 280 on their own lines) and empty only with a check-in;
  // mood and energy 1–5, sleep 0–24 h, bedtime + wake time both or neither (minutes, 5-minute steps), each or empty.
  {
    name: "diary_entry",
    table: "DiaryEntry",
    check: `(char_length("text") <= 2000 AND (char_length(btrim("text")) >= 1 OR "mood" IS NOT NULL OR "sleepHours" IS NOT NULL OR "energy" IS NOT NULL) AND ("mood" IS NULL OR "mood" BETWEEN 1 AND 5) AND ("energy" IS NULL OR "energy" BETWEEN 1 AND 5) AND ("sleepHours" IS NULL OR "sleepHours" BETWEEN 0 AND 24) AND (("bedtime" IS NULL) = ("wakeTime" IS NULL)) AND ("bedtime" IS NULL OR ("bedtime" BETWEEN 0 AND 1435 AND "bedtime" % 5 = 0 AND "wakeTime" BETWEEN 0 AND 1435 AND "wakeTime" % 5 = 0 AND "sleepHours" IS NOT NULL)))`,
    columns: 'id, date, mood, "sleepHours", energy, bedtime, "wakeTime"',
    label: "Diary entries that are empty or too long, or have an invalid mood, energy or sleep",
    fix: "Fix those diary entries first.",
  },
  // The weekly review's win: 1–280 characters, keyed by a Monday.
  {
    name: "week_review",
    table: "WeekReview",
    check: `(char_length(btrim("win")) BETWEEN 1 AND 280 AND extract(isodow FROM "weekStart") = 1)`,
    columns: '"weekStart", win',
    label: "Week reviews with an empty or too long win, or not on a Monday",
    fix: "Fix those week reviews first.",
  },
  // The breed quiz: Leitner box 0–5, counts never negative.
  {
    name: "breed_quiz_card",
    table: "BreedQuizCard",
    check: `("box" BETWEEN 0 AND 5 AND "right" >= 0 AND "wrong" >= 0)`,
    columns: 'breed, box, "right", "wrong"', // right is a reserved word in Postgres
    label: "Breed quiz cards with a bad box or a negative count",
    fix: "Fix those quiz cards first.",
  },
  // A seen sheep-calendar sight is keyed by its month, "YYYY-MM".
  {
    name: "sheep_season_sight",
    table: "SheepSeasonSight",
    check: `("month" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$')`,
    columns: "month",
    label: "Sheep calendar sights with a bad month",
    fix: "Fix those sights first.",
  },
  // A workout activity is cardio, a sport or bodyweight.
  {
    name: "workout_activity",
    table: "WorkoutActivity",
    check: `("kind" IN ('cardio', 'sport', 'bodyweight') AND char_length(btrim("name")) BETWEEN 1 AND 40)`,
    columns: "id, name, kind",
    label: "Workout activities with an unknown kind or a bad name",
    fix: "Fix those workout activities first.",
  },
  // An exercise is counted in reps or held for a time.
  {
    name: "exercise_measure",
    table: "Exercise",
    check: `("measure" IN ('reps', 'time') AND char_length(btrim("name")) BETWEEN 1 AND 40)`,
    columns: "id, name, measure",
    label: "Exercises with an unknown measure or a bad name",
    fix: "Fix those exercises first.",
  },
  // A finished workout has a duration; numbers stay in range.
  {
    name: "workout_valid",
    table: "Workout",
    check: WORKOUT_CHECK,
    columns: `id, date, "durationMin", "endedAt", effort, feel`,
    label: "Workouts without a duration, or with out-of-range numbers",
    fix: "Fix those workouts first.",
  },
  // A set has reps or seconds (exactly one of them), each at least 1.
  {
    name: "workout_set",
    table: "WorkoutSet",
    check: `(("reps" IS NULL) <> ("seconds" IS NULL) AND ("reps" IS NULL OR "reps" BETWEEN 1 AND 1000) AND ("seconds" IS NULL OR "seconds" BETWEEN 1 AND 7200))`,
    columns: `id, "workoutId", reps, seconds`,
    label: "Workout sets without exactly one of reps or seconds",
    fix: "Fix those workout sets first.",
  },
  // A template exercise: 1-10 sets, a target of at least 1, rest 0-600 s.
  {
    name: "template_exercise",
    table: "TemplateExercise",
    check: `("sets" BETWEEN 1 AND 10 AND "target" BETWEEN 1 AND 7200 AND "restSeconds" BETWEEN 0 AND 600)`,
    columns: `id, "templateId", sets, target, "restSeconds"`,
    label: "Template exercises with out-of-range sets, target or rest",
    fix: "Fix those template exercises first.",
  },
  // 1-14 workouts a week.
  {
    name: "workout_goal",
    table: "WorkoutGoal",
    check: `("perWeek" BETWEEN 1 AND 14)`,
    columns: `id, "perWeek"`,
    label: "Workout goals outside 1-14 a week",
    fix: "Fix the workout goal first.",
  },
  // A weigh-in between 20 and 300 kg.
  {
    name: "body_weight",
    table: "BodyWeight",
    check: `("kg" BETWEEN 20 AND 300)`,
    columns: "id, date, kg",
    label: "Weigh-ins outside 20-300 kg",
    fix: "Fix those weigh-ins first.",
  },
  // Investments: a trade's fields follow its type.
  {
    name: "investment_tx_valid",
    table: "InvestmentTx",
    check: `(
      "fees" >= 0 AND "tax" >= 0
      AND (
        ("type" IN ('buy', 'sell') AND "units" IS NOT NULL AND "units" > 0 AND "price" IS NOT NULL AND "price" > 0 AND "amount" IS NULL)
        OR ("type" = 'dividend' AND "amount" IS NOT NULL AND "amount" > 0 AND "units" IS NULL AND "price" IS NULL)
      )
    )`,
    columns: "id, date, type",
    label: "Investment trades with fields that don't match their type",
    fix: "Fix those trades first.",
  },
  {
    name: "instrument_valid",
    table: "Instrument",
    check: `(("targetPct" IS NULL OR "targetPct" BETWEEN 0 AND 100) AND "tobRate" BETWEEN 0 AND 0.05)`,
    columns: "id, ticker",
    label: "Funds with a target outside 0-100 % or an odd TOB rate",
    fix: "Fix those funds first.",
  },
  {
    name: "instrument_price_positive",
    table: "InstrumentPrice",
    check: `("close" > 0)`,
    columns: `id, "instrumentId", date`,
    label: "Fund prices of 0 or less",
    fix: "Delete those prices first.",
  },
  {
    name: "cpi_month_positive",
    table: "CpiMonth",
    check: `("index" > 0)`,
    columns: "month, index",
    label: "Inflation months with an index of 0 or less",
    fix: "Delete those months (the next fetch fills them in again).",
  },
  {
    name: "savings_account_rate",
    table: "SavingsAccount",
    check: `("ratePct" IS NULL OR "ratePct" BETWEEN 0 AND 20)`,
    columns: "id, name",
    label: "Savings accounts with a rate outside 0-20 %",
    fix: "Fix those rates first.",
  },
  {
    name: "savings_balance_valid",
    table: "SavingsBalance",
    check: `("balance" >= 0)`,
    columns: `id, "accountId", date`,
    label: "Savings balances below 0",
    fix: "Fix those balances first.",
  },
  // Crates: a track's numbers stay in range and its key is Camelot ("1A"–"12B").
  {
    name: "crate_track",
    table: "CrateTrack",
    check: `(
      char_length(btrim("artist")) BETWEEN 1 AND 120 AND char_length(btrim("title")) BETWEEN 1 AND 160
      AND ("year" IS NULL OR "year" BETWEEN 1900 AND 2100)
      AND ("bpm" IS NULL OR "bpm" BETWEEN 40 AND 250)
      AND ("energy" IS NULL OR "energy" BETWEEN 1 AND 5)
      AND ("musicalKey" IS NULL OR "musicalKey" ~ '^([1-9]|1[0-2])[AB]$')
      AND ("link" IS NULL OR "link" ~ '^https?://')
      AND ("genre" IS NULL OR char_length("genre") BETWEEN 1 AND 40)
      AND (("vinylId" IS NULL) = ("side" IS NULL)) AND ("side" IS NULL OR char_length("side") BETWEEN 1 AND 10)
    )`,
    columns: "id, artist, title",
    label: "Crate tracks with a bad name, key, BPM, year, energy, link, genre or side",
    fix: "Fix those tracks first.",
  },
  {
    name: "crate_valid",
    table: "Crate",
    check: `(char_length(btrim("name")) BETWEEN 1 AND 60)`,
    columns: "id, name",
    label: "Crates with an empty or too long name",
    fix: "Rename those crates first.",
  },
  {
    name: "vinyl",
    table: "Vinyl",
    check: `(
      char_length(btrim("artist")) BETWEEN 1 AND 120 AND char_length(btrim("title")) BETWEEN 1 AND 160
      AND ("price" IS NULL OR "price" >= 0)
      AND ("year" IS NULL OR "year" BETWEEN 1900 AND 2100)
      AND ("link" IS NULL OR "link" ~ '^https?://')
      AND ("cover" IS NULL OR "cover" ~ '^https://')
      AND ("boughtOn" IS NULL OR "owned")
      AND ("expenseId" IS NULL OR "boughtOn" IS NOT NULL)
      AND jsonb_typeof("tracklist") = 'array'
    )`,
    columns: "id, artist, title",
    label: "Vinyls with a bad name, price, year, link or tracklist",
    fix: "Fix those records first.",
  },
  {
    name: "dj_set",
    table: "DjSet",
    check: `(char_length(btrim("name")) BETWEEN 1 AND 80)`,
    columns: "id, name",
    label: "Sets with an empty or too long name",
    fix: "Rename those sets first.",
  },
  {
    name: "acid_pattern",
    table: "AcidPattern",
    check: `(
      char_length(btrim("name")) BETWEEN 1 AND 60
      AND "bpm" BETWEEN 60 AND 200 AND "length" BETWEEN 1 AND 16
      AND "wave" IN ('saw', 'square')
      AND "cutoff" BETWEEN 0 AND 100 AND "resonance" BETWEEN 0 AND 100 AND "envMod" BETWEEN 0 AND 100
      AND "decay" BETWEEN 0 AND 100 AND "accent" BETWEEN 0 AND 100 AND "swing" BETWEEN 0 AND 100
      AND "root" BETWEEN 0 AND 11 AND "scale" IN ('minor', 'phrygian', 'dorian', 'blues', 'chromatic')
      AND jsonb_typeof("steps") = 'array'
    )`,
    columns: "id, name",
    label: "303 patterns with a setting out of range",
    fix: "Fix those patterns first.",
  },
  {
    name: "acid_training_round",
    table: "AcidTrainingRound",
    check: `(
      (("mode" = 'notes' AND "level" BETWEEN 1 AND 4) OR ("mode" = 'sound' AND "level" BETWEEN 1 AND 2))
      AND "total" >= 1 AND "correct" BETWEEN 0 AND "total"
    )`,
    columns: "id, mode, level",
    label: "Ear-training rounds with a bad mode, level or score",
    fix: "Delete those rounds first.",
  },
];

/** Public tables without RLS, and those the Supabase API roles still hold grants on. */
export async function apiExposure(pool: Pool): Promise<{ withoutRls: string[]; granted: string[] }> {
  const open = await pool.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity`
  );
  const granted = await pool.query<{ table_name: string }>(
    `SELECT DISTINCT table_name FROM information_schema.role_table_grants
     WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')`
  );
  return { withoutRls: open.rows.map((r) => r.tablename), granted: granted.rows.map((r) => r.table_name) };
}
