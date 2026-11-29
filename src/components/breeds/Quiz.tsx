"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { answerQuiz } from "@/lib/actions/breeds";
import { BREEDS_BY_SLUG, breedPhoto } from "@/lib/breeds/breeds";
import { optionsFor } from "@/lib/breeds/quiz";

/** One photo, four names; a breed you get wrong comes back once more at the end of this round. */
export function Quiz({ queue }: { queue: string[] }) {
  const [list, setList] = useState(queue);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (index >= list.length) {
    return (
      <section className="card flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-foreground">{list.length === 0 ? "Nothing to quiz today" : "Done for today"}</h2>
        <p className="text-sm text-ink-muted">
          {queue.length > 0 && `${right} of ${queue.length} right first time. `}Breeds come back when they&apos;re due, and a few new ones each day.
        </p>
        <div>
          <Link href="/sheep" className="btn btn-outline inline-flex min-h-11 px-4 text-sm">
            Back to Sheep
          </Link>
        </div>
      </section>
    );
  }

  const slug = list[index];
  const breed = BREEDS_BY_SLUG.get(slug)!;
  const options = optionsFor(slug, index);
  // A breed asked a second time this round (after a wrong answer) isn't scored again.
  const retry = list.indexOf(slug) < index;

  function pick(choice: string) {
    if (picked) return;
    setPicked(choice);
    const ok = choice === slug;
    if (retry) return;
    if (ok) setRight((n) => n + 1);
    else setList((l) => [...l, slug]);
    startTransition(async () => {
      const result = await answerQuiz(slug, ok).catch(() => ({ ok: false as const, error: "Couldn't save that answer." }));
      setError(result.ok ? null : result.error);
    });
  }

  function next() {
    setPicked(null);
    setIndex((i) => i + 1);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink-muted tabular-nums">
        {retry ? "Once more" : `${index + 1} of ${queue.length}`}
      </p>
      <figure className="overflow-hidden rounded-2xl border border-border bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local photo, already sized */}
        <img key={slug} src={breedPhoto(slug)} alt="A sheep to identify" className="aspect-[4/3] w-full object-cover" />
      </figure>
      <div className="flex flex-col gap-2">
        {options.map((o) => {
          const name = BREEDS_BY_SLUG.get(o)!.name;
          const tone = !picked ? "btn-outline" : o === slug ? "btn-primary" : o === picked ? "btn-danger" : "btn-outline opacity-60";
          return (
            <button key={o} type="button" disabled={Boolean(picked)} onClick={() => pick(o)} className={`btn ${tone} inline-flex min-h-12 justify-start px-4 text-left`}>
              {name}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="flex flex-col gap-3" aria-live="polite">
          <p className={picked === slug ? "text-positive-text" : "text-critical"}>
            {picked === slug ? "Right! " : "Not quite. "}
            It&apos;s a <Link href={`/sheep/${slug}`} className="font-semibold underline">{breed.name}</Link> ({breed.origin}).
          </p>
          <div>
            <button type="button" onClick={next} className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
              Next
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-critical">{error}</p>}
    </div>
  );
}
