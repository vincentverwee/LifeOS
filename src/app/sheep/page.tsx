import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, CalendarDays } from "lucide-react";
import { seasonOf } from "@/lib/breeds/calendar";
import { wordOfDay } from "@/lib/breeds/words";
import { PageHeader } from "@/components/ui/PageHeader";
import { BreedGrid } from "@/components/breeds/BreedGrid";
import { BREEDS, breedOfDay, breedPhoto, orderBreeds, sightingPhotoUrl } from "@/lib/breeds/breeds";
import { getOwnPhotos, getQuiz, getSeenMonths, getSpotted } from "@/lib/data/breeds";
import { getTodayKey } from "@/lib/today";
import { THEME } from "@/lib/theme";

export default async function SheepPage() {
  if (THEME === "cat") notFound(); // sheep site only
  const todayKey = await getTodayKey();
  const [spotted, ownPhotos, quiz, seen] = await Promise.all([getSpotted(), getOwnPhotos(), getQuiz(todayKey), getSeenMonths(todayKey.slice(0, 4))]);
  const ordered = orderBreeds(BREEDS, spotted);
  const today = breedOfDay(todayKey);
  const ownToday = ownPhotos.get(today.slug);
  const season = seasonOf(todayKey);
  const word = wordOfDay(todayKey);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        section="breeds"
        title="Sheep"
        subtitle={`${spotted.size} of ${BREEDS.length} spotted`}
        action={
          <div className="flex shrink-0 gap-2">
            <Link href="/sheep/quiz" className="btn btn-outline inline-flex min-h-11 items-center px-4 text-sm font-semibold">
              Quiz{quiz.queue.length > 0 && <span className="ml-1.5 tabular-nums text-ink-muted">{quiz.queue.length}</span>}
            </Link>
            <Link href="/sheep/identify" className="btn btn-primary inline-flex min-h-11 items-center px-4 text-sm font-semibold">
              Identify
            </Link>
          </div>
        }
      />
      {/* the Home tile names today's season and breed; this is where a tap on it lands */}
      <div className="flex flex-col gap-3">
        <Link href="/sheep/calendar" className="tap card flex min-h-11 items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-primary">
            <CalendarDays size={28} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-sm text-ink-muted">
              Now in the sheep year · {season.month}
              {seen.has(todayKey.slice(0, 7)) && " · seen ✓"}
            </span>
            <span className="truncate font-semibold text-foreground">{season.title}</span>
            <span className="truncate text-sm text-ink-muted">{season.short}</span>
          </span>
          <span aria-hidden="true" className="ml-auto text-xl text-ink-muted">›</span>
        </Link>
        <Link href={`/sheep/${today.slug}`} className="tap card flex min-h-11 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local photo */}
          <img src={ownToday ? sightingPhotoUrl(ownToday) : breedPhoto(today.slug)} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
          <span className="flex min-w-0 flex-col">
            <span className="text-sm text-ink-muted">Breed of the day{spotted.has(today.slug) && " · spotted"}</span>
            <span className="truncate font-semibold text-foreground">{today.name}</span>
            <span className="truncate text-sm text-ink-muted">{today.origin}</span>
          </span>
          <span aria-hidden="true" className="ml-auto text-xl text-ink-muted">›</span>
        </Link>
        <div className="card flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-primary">
            <BookOpen size={26} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-sm text-ink-muted">Word of the day</span>
            <span className="font-semibold text-foreground">{word.word}</span>
            <span className="text-sm text-ink-muted">{word.means}</span>
          </span>
        </div>
      </div>
      <BreedGrid breeds={ordered} spotted={[...spotted.keys()]} ownPhotos={Object.fromEntries(ownPhotos)} />
    </div>
  );
}
