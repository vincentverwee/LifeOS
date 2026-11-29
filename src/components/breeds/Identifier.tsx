"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { breedPhoto, type Breed } from "@/lib/breeds/breeds";
import { leaders, matches, nextQuestion, QUESTIONS, type Answers, type Trait } from "@/lib/breeds/identify";

/** Matches shown before "Show all". */
const SHOWN = 12;
/** Near misses (one answer off) shown under the matches. */
const ALMOST = 6;
/** This device's last "Where are you?" answer, so it isn't asked every time. */
const REGION_KEY = "breeds-identify-region";

const optionLabel = (trait: Trait, value: string) =>
  QUESTIONS.find((q) => q.trait === trait)?.options.find(([v]) => v === value)?.[1] ?? value;

// The saved region is read through useSyncExternalStore (localStorage isn't there on the server):
// a stored value, "skip", or null = not asked yet.
const regionListeners = new Set<() => void>();
const subscribeRegion = (listener: () => void) => {
  regionListeners.add(listener);
  return () => regionListeners.delete(listener);
};
function readRegion(): string | null {
  try {
    return localStorage.getItem(REGION_KEY);
  } catch {
    return null;
  }
}
function saveRegion(value: string | null | undefined) {
  try {
    if (value === undefined) localStorage.removeItem(REGION_KEY);
    else localStorage.setItem(REGION_KEY, value ?? "skip");
  } catch {
    // private mode or blocked storage: it just asks again next time
  }
  regionListeners.forEach((l) => l());
}
function regionAnswer(saved: string | null): Answers {
  if (saved === "skip") return { region: null };
  return saved && QUESTIONS[0].options.some(([v]) => v === saved) ? { region: saved } : {};
}

/** A compact photo card: three in a row on a phone, so many fit on screen while you answer. */
function BreedCard({ breed }: { breed: Breed }) {
  return (
    <li>
      <Link href={`/sheep/${breed.slug}`} className="tap block overflow-hidden rounded-xl border border-border bg-surface hover:border-primary">
        <div className="aspect-square bg-surface-muted">
          {/* eslint-disable-next-line @next/next/no-img-element -- small local photos, already sized */}
          <img src={breedPhoto(breed.slug)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </div>
        <p className="truncate px-2 py-1.5 text-xs font-semibold text-foreground">{breed.name}</p>
      </Link>
    </li>
  );
}

/** One question at a time ("Where are you?" first, remembered); the breeds that still fit shrink underneath. */
export function Identifier() {
  // `picked` holds every answer except where you are, which lives in this device's storage.
  const [picked, setPicked] = useState<Answers>({});
  const [showAll, setShowAll] = useState(false);
  const savedRegion = useSyncExternalStore(subscribeRegion, readRegion, () => null);
  const answers: Answers = { ...regionAnswer(savedRegion), ...picked };

  const question = nextQuestion(answers);
  const top = leaders(answers);
  const exact = top[0]?.misses === 0;
  const shown = showAll ? top : top.slice(0, SHOWN);
  const almost = matches(answers)
    .filter((m) => m.misses === top[0].misses + 1)
    .slice(0, ALMOST);
  const answered = Object.entries(answers) as [Trait, string | null][];

  const update = (next: Answers) => {
    setPicked(next);
    setShowAll(false);
  };
  const answer = (trait: Trait, value: string | null) => {
    if (trait === "region") {
      saveRegion(value);
      setShowAll(false);
    } else update({ ...picked, [trait]: value });
  };
  const undo = (trait: Trait) => {
    if (trait === "region") {
      saveRegion(undefined);
      setShowAll(false);
      return;
    }
    const next = { ...picked };
    delete next[trait];
    update(next);
  };
  // Start over keeps where you are (it isn't in `picked`).
  const startOver = () => update({});

  const chipLabel = (trait: Trait, value: string | null) =>
    trait === "region" ? (value ? `In ${optionLabel(trait, value)}` : "Anywhere") : value ? optionLabel(trait, value) : `${trait[0].toUpperCase()}${trait.slice(1)}: not sure`;

  return (
    <div className="flex flex-col gap-5">
      {question ? (
        <section className="card flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-foreground">{question.question}</h2>
          <div className="flex flex-col gap-2">
            {question.options.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => answer(question.trait, value)}
                className="btn btn-outline inline-flex min-h-12 justify-start px-4 text-left"
              >
                {label}
              </button>
            ))}
            <button type="button" onClick={() => answer(question.trait, null)} className="btn btn-ghost inline-flex min-h-11 justify-start px-4 text-sm">
              {question.trait === "region" ? "Skip" : "Not sure"}
            </button>
          </div>
        </section>
      ) : (
        <section className="card">
          <h2 className="text-lg font-semibold text-foreground">
            {top.length === 1 ? "Best match" : exact ? `It's one of these ${top.length}` : "Closest matches"}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {exact ? "Tap one to compare it with what you see." : "Nothing fits every answer; these fit the most. Tap an answer below to change it."}
          </p>
        </section>
      )}

      {answered.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {answered.map(([trait, value]) => (
            <button
              key={trait}
              type="button"
              onClick={() => undo(trait)}
              aria-label={`Change: ${chipLabel(trait, value)}`}
              className="btn btn-outline inline-flex min-h-11 px-3 text-sm"
            >
              {chipLabel(trait, value)} ✕
            </button>
          ))}
          {answered.some(([trait]) => trait !== "region") && (
            <button type="button" onClick={startOver} className="btn btn-ghost inline-flex min-h-11 px-3 text-sm">
              Start over
            </button>
          )}
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="section-title">
          {exact ? `${top.length} ${top.length === 1 ? "breed fits" : "breeds fit"}` : "Closest"}
        </h2>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {shown.map(({ breed }) => (
            <BreedCard key={breed.slug} breed={breed} />
          ))}
        </ul>
        {top.length > SHOWN && (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="btn btn-ghost -mx-3 inline-flex min-h-11 self-start px-3 text-sm">
            {showAll ? "Show fewer" : `Show all ${top.length}`}
          </button>
        )}
      </section>

      {answered.some(([trait, value]) => trait !== "region" && value) && almost.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="section-title">Almost: one answer off</h2>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {almost.map(({ breed }) => (
              <BreedCard key={breed.slug} breed={breed} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
