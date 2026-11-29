import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { comingUp, seasonOf } from "@/lib/breeds/calendar";
import { getTodayKey } from "@/lib/today";
import { THEME } from "@/lib/theme";

export const metadata = { title: "Sheep calendar" };

export default async function SheepCalendarPage() {
  if (THEME === "cat") notFound(); // sheep site only
  const todayKey = await getTodayKey();
  const now = seasonOf(todayKey);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/sheep", label: "Sheep" }} title="Sheep calendar" subtitle="Where the shepherd's year is now" />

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
    </div>
  );
}
