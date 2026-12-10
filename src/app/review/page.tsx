import { WeekStory } from "@/components/review/WeekStory";
import { getReview, weekSpan } from "@/lib/data/review";
import { mondayOf } from "@/lib/lessons/stats";
import { addDays } from "@/lib/reminders/schedule";
import { buildStory, defaultWeek, monthRange, parseMonth, parseWeek, prevMonth } from "@/lib/review/week";
import { THEME } from "@/lib/theme";
import { getTimeZone, getTodayKey } from "@/lib/today";

export const metadata = { title: "Your week" };

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** "3 – 9 Nov", or "27 Oct – 2 Nov" across months. */
function weekLabel(monday: string): string {
  const sunday = addDays(monday, 6);
  const from = dayMonth.format(new Date(`${monday}T00:00:00Z`));
  const to = dayMonth.format(new Date(`${sunday}T00:00:00Z`));
  return monday.slice(5, 7) === sunday.slice(5, 7) ? `${from.split(" ")[0]} – ${to}` : `${from} – ${to}`;
}

/** The weekly review: last Mon–Sun (this week on Sundays), `?week=<monday>`, or a month with `?month=YYYY-MM`. */
export default async function ReviewPage({ searchParams }: PageProps<"/review">) {
  const [todayKey, tz, params] = await Promise.all([getTodayKey(), getTimeZone(), searchParams]);

  const month = parseMonth(params.month, todayKey);
  if (month) {
    const { first, last } = monthRange(month);
    const prev = monthRange(prevMonth(month));
    const summary = await getReview({ first, last, prevFirst: prev.first, prevLast: prev.last }, todayKey, tz, true);
    const next = addDays(last, 1);
    return (
      <WeekStory
        key={month}
        cards={buildStory(summary, THEME, "month")}
        week={null}
        label={monthYear.format(new Date(`${first}T00:00:00Z`))}
        prev={{ href: `/review?month=${prevMonth(month)}`, label: "‹ Month before" }}
        next={next <= todayKey ? { href: `/review?month=${next.slice(0, 7)}`, label: "Month after ›" } : null}
        win={null}
      />
    );
  }

  const week = parseWeek(params.week, todayKey) ?? defaultWeek(todayKey);
  const summary = await getReview(weekSpan(week), todayKey, tz);
  const next = addDays(week, 7);

  return (
    <WeekStory
      key={week}
      cards={buildStory(summary, THEME)}
      week={week}
      label={`Week of ${weekLabel(week)}`}
      prev={{ href: `/review?week=${addDays(week, -7)}`, label: "‹ Week before" }}
      next={next <= mondayOf(todayKey) ? { href: `/review?week=${next}`, label: "Week after ›" } : null}
      win={summary.win}
    />
  );
}
