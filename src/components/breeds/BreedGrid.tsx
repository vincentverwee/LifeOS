"use client";

import Link from "next/link";
import { useState } from "react";
import { Sheep } from "@/components/icons/Sheep";
import { breedPhoto, sightingPhotoUrl, USE_LABELS, type Breed, type BreedUse } from "@/lib/breeds/breeds";

type Filter = "all" | "spotted" | "not-yet" | BreedUse;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "spotted", label: "Spotted" },
  { id: "not-yet", label: "Not yet" },
  ...(Object.entries(USE_LABELS) as [BreedUse, string][]).map(([id, label]) => ({ id, label })),
];

/** Every breed as a photo card, narrowed by search and one chip; spotted ones carry a green sheep. */
export function BreedGrid({
  breeds,
  spotted,
  ownPhotos,
}: {
  breeds: Breed[];
  spotted: string[];
  /** Breed slug → your newest photo of it, shown instead of the stock photo. */
  ownPhotos: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const seen = new Set(spotted);
  const q = query.trim().toLowerCase();
  const shown = breeds.filter(
    (b) =>
      (filter === "all" ||
        (filter === "spotted" && seen.has(b.slug)) ||
        (filter === "not-yet" && !seen.has(b.slug)) ||
        b.use === filter) &&
      (!q || b.name.toLowerCase().includes(q) || b.origin.toLowerCase().includes(q)),
  );

  return (
    <div className="flex flex-col gap-3">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search breeds"
        placeholder="Search a breed or country"
        className="field"
      />
      <div role="group" aria-label="Filter" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FILTERS.map((f) => {
          const on = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(f.id)}
              className={`btn inline-flex min-h-11 shrink-0 px-4 text-sm ${on ? "btn-primary" : "btn-outline"}`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <p className="py-4 text-center text-sm text-ink-muted">No breeds match.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shown.map((b) => (
            <li key={b.slug}>
              <Link href={`/breeds/${b.slug}`} className="tap block overflow-hidden rounded-2xl border border-border bg-surface hover:border-primary">
                <div className="relative aspect-[4/3] bg-surface-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small local photos, already sized */}
                  <img
                    src={ownPhotos[b.slug] ? sightingPhotoUrl(ownPhotos[b.slug]) : breedPhoto(b.slug)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  {seen.has(b.slug) && (
                    <span className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-surface text-primary shadow-sm">
                      <Sheep size={22} decorative />
                      <span className="sr-only">Spotted</span>
                    </span>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="truncate text-sm font-semibold text-foreground">{b.name}</p>
                  <p className="truncate text-xs text-ink-muted">{b.origin}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
