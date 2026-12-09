"use client";

import Link from "next/link";
import { useState } from "react";
import type { TrackRow } from "@/lib/data/crates";
import { usbLine } from "@/lib/crates/usb";
import { useLookup } from "./TrackLookup";
import { TrackLink } from "./ui";

/** Search every track by artist, title, label, key or genre (and your USB); without a query the newest few. */
export function TrackSearch({ tracks, recent = 8, usb = false }: { tracks: TrackRow[]; recent?: number; usb?: boolean }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const shown = query
    ? tracks.filter((t) => [t.artist, t.title, t.label, t.musicalKey, t.genre].some((v) => v?.toLowerCase().includes(query)))
    : tracks.slice(0, recent);
  const onUsb = useLookup({ q: query }, usb)?.usb ?? [];
  return (
    <section className="flex flex-col gap-2">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={usb ? "Search your tracks and USB" : `Search ${tracks.length} ${tracks.length === 1 ? "track" : "tracks"}`}
        aria-label="Search tracks"
        className="field"
      />
      {!query && shown.length > 0 && <h2 className="section-title mt-2">Recently added</h2>}
      {shown.length > 0 ? (
        <ul className="card-list">
          {shown.map((t) => (
            <li key={t.id} className="flex">
              <TrackLink track={t} />
            </li>
          ))}
        </ul>
      ) : (
        query && <p className="text-sm text-ink-muted">None of your tracks match “{q}”.</p>
      )}
      {query && onUsb.length > 0 && (
        <>
          <h2 className="section-title mt-2">On your USB</h2>
          <ul className="card-list">
            {onUsb.map((u) => (
              <li key={u.id}>
                <Link href={`/crates/add?usb=${u.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-foreground">
                      {u.artist ? `${u.artist} – ` : ""}
                      {u.title}
                    </span>
                    <span className="block truncate text-[13px] text-ink-muted">{usbLine(u)}</span>
                  </span>
                  <span className="shrink-0 text-sm text-ink-muted">+ Add</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
