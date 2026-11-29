"use client";

import Link from "next/link";
import { useState } from "react";
import { breedPhoto } from "@/lib/breeds/breeds";
import { leaders, matches, nextQuestion, QUESTIONS, type Answers, type Trait } from "@/lib/breeds/identify";

/** Breeds shown under the question. */
const SHOWN = 6;

const optionLabel = (trait: Trait, value: string) =>
  QUESTIONS.find((q) => q.trait === trait)?.options.find(([v]) => v === value)?.[1] ?? value;

/** One question at a time; the breeds that still fit shrink underneath. */
export function Identifier() {
  const [answers, setAnswers] = useState<Answers>({});
  const question = nextQuestion(answers);
  const top = leaders(answers);
  const exact = top[0]?.misses === 0;
  const shown = (top.length > 0 ? top : matches(answers)).slice(0, SHOWN);
  const answered = Object.entries(answers) as [Trait, string | null][];

  const answer = (trait: Trait, value: string | null) => setAnswers((a) => ({ ...a, [trait]: value }));
  const undo = (trait: Trait) =>
    setAnswers((a) => {
      const next = { ...a };
      delete next[trait];
      return next;
    });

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
              Not sure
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
              aria-label={`Change: ${value ? optionLabel(trait, value) : "not sure"}`}
              className="btn btn-outline inline-flex min-h-11 px-3 text-sm"
            >
              {value ? optionLabel(trait, value) : `${trait[0].toUpperCase()}${trait.slice(1)}: not sure`} ✕
            </button>
          ))}
          <button type="button" onClick={() => setAnswers({})} className="btn btn-ghost inline-flex min-h-11 px-3 text-sm">
            Start over
          </button>
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="section-title">
          {exact ? `${top.length} ${top.length === 1 ? "breed fits" : "breeds fit"}` : "Closest"}
          {top.length > SHOWN && `, showing ${SHOWN}`}
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shown.map(({ breed }) => (
            <li key={breed.slug}>
              <Link href={`/breeds/${breed.slug}`} className="tap block overflow-hidden rounded-2xl border border-border bg-surface hover:border-primary">
                <div className="aspect-[4/3] bg-surface-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small local photos, already sized */}
                  <img src={breedPhoto(breed.slug)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </div>
                <div className="p-2.5">
                  <p className="truncate text-sm font-semibold text-foreground">{breed.name}</p>
                  <p className="truncate text-xs text-ink-muted">{breed.origin}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
