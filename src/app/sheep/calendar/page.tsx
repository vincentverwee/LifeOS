import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Disclosure } from "@/components/Disclosure";
import { Sheep } from "@/components/icons/Sheep";
import { SeasonSeen } from "@/components/breeds/SeasonSeen";
import { comingUp, seasonOf, SHEEP_YEAR } from "@/lib/breeds/calendar";
import { SHEEP_WORDS } from "@/lib/breeds/words";
import { getSeenMonths } from "@/lib/data/breeds";
import { getTodayKey } from "@/lib/today";
import { THEME } from "@/lib/theme";

export const metadata = { title: "Sheep calendar" };

export default async function SheepCalendarPage() {
  if (THEME === "cat") notFound(); // sheep site only
  const todayKey = await getTodayKey();
  const now = seasonOf(todayKey);
  const year = todayKey.slice(0, 4);
  const seen = await getSeenMonths(year);
  const thisMonth = todayKey.slice(0, 7);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/sheep", label: "Sheep" }} title="Sheep calendar" subtitle="The shepherd's year, and the words that go with it" />

      <section className="card flex flex-col gap-3 border-primary">
        <div>
          <p className="text-sm text-ink-muted">Now · {now.month}</p>
          <h2 className="text-xl font-semibold text-foreground">{now.title}</h2>
        </div>
        <dl className="flex flex-col gap-3">
          {(
            [
              ["What it means", now.means],
              ["What's happening", now.happening],
              ["Look out for", now.lookFor],
            ] as const
          ).map(([label, text]) => (
            <div key={label}>
              <dt className="section-title">{label}</dt>
              <dd className="mt-0.5 text-foreground">{text}</dd>
            </div>
          ))}
        </dl>
        <div className="border-t border-border pt-3">
          <SeasonSeen seen={seen.has(thisMonth)} what={now.title.toLowerCase()} />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="section-title">
          Your sheep year · {seen.size} of 12 seen in {year}
        </h2>
        {/* one dot per month: filled = its sight ticked off, faded = still to come */}
        <ol className="flex justify-between gap-1" aria-label={`Seen ${seen.size} of 12 months' sights in ${year}`}>
          {SHEEP_YEAR.map((m, i) => {
            const key = `${year}-${String(i + 1).padStart(2, "0")}`;
            const done = seen.has(key);
            return (
              <li key={key} className={`flex flex-col items-center gap-1 text-[11px] text-ink-muted ${key > thisMonth ? "opacity-50" : ""}`}>
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${done ? "bg-primary text-background" : "border border-border"} ${key === thisMonth ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
                >
                  {done && <Sheep size={16} decorative />}
                </span>
                {m.month[0]}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="section-title">Coming up</h2>
        <ul className="card-list">
          {comingUp(todayKey).map((m) => (
            <li key={m.month} className="flex flex-col gap-0.5 p-3">
              <span className="text-sm text-ink-muted">{m.month}</span>
              <span className="font-semibold text-foreground">{m.title}</span>
              <span className="text-sm text-foreground">{m.means}</span>
            </li>
          ))}
        </ul>
      </section>

      <Disclosure id="words" title={`Sheep words (${SHEEP_WORDS.length})`}>
        <dl className="flex flex-col gap-2 pb-3">
          {SHEEP_WORDS.map((w) => (
            <div key={w.word}>
              <dt className="font-semibold text-foreground">{w.word}</dt>
              <dd className="text-sm text-ink-muted">{w.means}</dd>
            </div>
          ))}
        </dl>
      </Disclosure>
    </div>
  );
}
