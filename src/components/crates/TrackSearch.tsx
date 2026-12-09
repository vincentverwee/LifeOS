"use client";

import { useState } from "react";
import type { TrackRow } from "@/lib/data/crates";
import { TrackLink } from "./ui";

/** Search every track by artist, title, label or key; without a query the newest few. */
export function TrackSearch({ tracks, recent = 8 }: { tracks: TrackRow[]; recent?: number }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const shown = query
    ? tracks.filter((t) => [t.artist, t.title, t.label, t.musicalKey].some((v) => v?.toLowerCase().includes(query)))
    : tracks.slice(0, recent);
  return (
    <section className="flex flex-col gap-2">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={`Search ${tracks.length} ${tracks.length === 1 ? "track" : "tracks"}`}
        aria-label="Search tracks"
        className="field"
      />
      {!query && <h2 className="section-title mt-2">Recently added</h2>}
      {shown.length > 0 ? (
        <ul className="card-list">
          {shown.map((t) => (
            <li key={t.id} className="flex">
              <TrackLink track={t} />
            </li>
          ))}
        </ul>
      ) : (
        query && <p className="text-sm text-ink-muted">Nothing matches “{q}”.</p>
      )}
    </section>
  );
}
