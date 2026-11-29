"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveHomeTiles } from "@/lib/homeTiles";

type Tile = { kind: string; name: string; on: boolean };

/** Which Home tiles this device shows, and in what order (/settings → Home tiles). */
export function HomeTilesSettings({ initial }: { initial: Tile[] }) {
  const router = useRouter();
  const [tiles, setTiles] = useState(initial);

  const save = (next: Tile[]) => {
    setTiles(next);
    saveHomeTiles(next);
    // Home sits in the client router cache (staleTimes 60 s); this drops it.
    router.refresh();
  };
  const toggle = (i: number) => save(tiles.map((t, j) => (j === i ? { ...t, on: !t.on } : t)));
  const move = (i: number, by: -1 | 1) => {
    const next = [...tiles];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    save(next);
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-title">Home tiles</h2>
      <p className="text-sm text-ink-muted">Which tiles Home shows on this device, and in what order.</p>
      <ul className="card-list sm:max-w-sm">
        {tiles.map((t, i) => (
          <li key={t.kind} className="flex items-center gap-1 px-3">
            <button
              type="button"
              role="switch"
              aria-checked={t.on}
              onClick={() => toggle(i)}
              className="tap flex min-h-11 flex-1 items-center gap-3 rounded-xl text-left"
            >
              <span
                aria-hidden="true"
                className={`relative h-6 w-10 shrink-0 rounded-full transition-colors motion-reduce:transition-none ${
                  t.on ? "bg-primary" : "bg-surface-muted ring-1 ring-border"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-[left] motion-reduce:transition-none ${
                    t.on ? "left-[1.125rem]" : "left-0.5"
                  }`}
                />
              </span>
              <span className={`text-sm font-medium ${t.on ? "text-foreground" : "text-ink-muted"}`}>{t.name}</span>
            </button>
            <button
              type="button"
              onClick={() => move(i, -1)}
              disabled={i === 0}
              aria-label={`Move ${t.name} up`}
              className="btn btn-ghost h-11 w-11"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => move(i, 1)}
              disabled={i === tiles.length - 1}
              aria-label={`Move ${t.name} down`}
              className="btn btn-ghost h-11 w-11"
            >
              ↓
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
