import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { getDoneLessons, getPatterns, getTrainingRounds } from "@/lib/data/crates";
import { ACID_LESSONS } from "@/lib/crates/acidLessons";
import { NOTE_NAMES } from "@/lib/crates/acid";
import { MAX_LEVEL, passed, trainingStreak, unlockedLevel, type TrainingMode } from "@/lib/crates/training";
import { getTodayKey } from "@/lib/today";
import { formatDate } from "@/lib/format";

export const metadata = { title: "303" };

const MODES: { mode: TrainingMode; title: string; text: string }[] = [
  { mode: "notes", title: "Notes", text: "Hear a line, rebuild it on the grid" },
  { mode: "sound", title: "Sound", text: "Hear the filter: low, mid or high?" },
];

export default async function AcidPage() {
  const [patterns, done, rounds, todayKey] = await Promise.all([getPatterns(), getDoneLessons(), getTrainingRounds(), getTodayKey()]);
  const streak = trainingStreak(
    rounds.map((r) => r.playedOn),
    todayKey,
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        section="crates"
        title="303"
        subtitle="Learn to write acid lines"
        action={
          <Link href="/crates/acid/new" className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
            + Pattern
          </Link>
        }
      />

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <h2 className="section-title">Ear training</h2>
          {streak > 0 && (
            <span className="text-sm text-ink-muted">
              {streak} {streak === 1 ? "day" : "days"} in a row
            </span>
          )}
        </div>
        <ul className="card-list">
          {MODES.map(({ mode, title, text }) => {
            const level = unlockedLevel(rounds, mode);
            const last = rounds.filter((r) => r.mode === mode).slice(0, 10).reverse();
            return (
              <li key={mode}>
                <Link href={`/crates/acid/train?mode=${mode}&level=${level}`} className="tap flex min-h-11 items-center gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">
                      {title} <span className="text-sm font-normal text-ink-muted">· level {level} of {MAX_LEVEL[mode]}</span>
                    </span>
                    <span className="block text-[13px] text-ink-muted">{text}</span>
                  </span>
                  {last.length > 0 && (
                    <span className="flex h-6 items-end gap-0.5" aria-label={`Last ${last.length} scores`}>
                      {last.map((r, i) => (
                        <span
                          key={i}
                          className={`w-1.5 rounded-sm ${passed(r) ? "bg-good" : "bg-ink-muted/40"}`}
                          style={{ height: `${Math.max(12, (r.correct / r.total) * 100)}%` }}
                        />
                      ))}
                    </span>
                  )}
                  <ChevronRight size={16} className="text-ink-muted" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="text-[13px] text-ink-muted">A level opens when 3 of your last 5 rounds at the one before score 80 % or more.</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="section-title">
          Learn ({done.size}/{ACID_LESSONS.length})
        </h2>
        <ol className="card-list">
          {ACID_LESSONS.map((l, i) => (
            <li key={l.id}>
              <Link href={`/crates/acid/new?lesson=${l.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    done.has(l.id) ? "bg-good text-white" : "bg-surface-muted text-ink-muted"
                  }`}
                >
                  {done.has(l.id) ? <Check size={14} aria-label="Done" /> : i + 1}
                </span>
                <span className="flex-1">{l.title}</span>
                <ChevronRight size={16} className="text-ink-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="section-title">Your patterns</h2>
        {patterns.length === 0 ? (
          <p className="text-sm text-ink-muted">Start with lesson 1, or tap + Pattern. The editor needs your phone sideways.</p>
        ) : (
          <ul className="card-list">
            {patterns.map((p) => (
              <li key={p.id}>
                <Link href={`/crates/acid/${p.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="block truncate text-[13px] text-ink-muted">
                      {[`${p.bpm} bpm`, `${NOTE_NAMES[p.root]} ${p.scale}`, p.crate?.name, formatDate(p.updatedAt)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
