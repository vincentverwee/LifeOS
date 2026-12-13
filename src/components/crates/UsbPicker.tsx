"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import type { UsbRow } from "@/lib/data/crates";
import { addUsbToCrate, removeFromCrate } from "@/lib/actions/crates";
import { formatDuration } from "@/lib/crates/usb";
import { UndoBar } from "@/components/ui/UndoBar";

type Props = {
  crateId: string;
  genres: { genre: string; tracks: number }[];
  open: string | null;
  tracks: UsbRow[];
  /** matchKey → your track id */
  yours: Record<string, string>;
  inCrate: string[];
};

/** The crate page's "Add from your USB": tap a genre, then Add puts a file straight into this crate. */
export function UsbPicker({ crateId, genres, open, tracks, yours, inCrate }: Props) {
  const [added, setAdded] = useState<Record<string, string>>({}); // usb id → track id, added this visit
  const [undo, setUndo] = useState<{ message: string; usbId: string; trackId: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  const inSet = new Set(inCrate);
  const byLevel = new Map<string, UsbRow[]>();
  for (const t of tracks) byLevel.set(t.level ?? "", [...(byLevel.get(t.level ?? "") ?? []), t]);

  const forget = (usbId: string) =>
    setAdded((a) => {
      const next = { ...a };
      delete next[usbId];
      return next;
    });

  function add(u: UsbRow) {
    setAdded((a) => ({ ...a, [u.id]: "" }));
    start(async () => {
      const r = await addUsbToCrate(crateId, u.id);
      if (r.ok) {
        setAdded((a) => ({ ...a, [u.id]: r.trackId }));
        setUndo({ message: `Added ${u.title}`, usbId: u.id, trackId: r.trackId });
        setError(null);
      } else {
        forget(u.id);
        setError(r.error);
      }
    });
  }

  function undoAdd(u: { usbId: string; trackId: string }) {
    setUndo(null);
    forget(u.usbId);
    start(async () => {
      await removeFromCrate(crateId, u.trackId);
    });
  }

  const chip = "btn flex min-h-11 shrink-0 snap-start border px-3.5 text-sm whitespace-nowrap";
  const on = "border-primary bg-primary text-primary-foreground";
  const off = "border-border bg-surface text-foreground hover:bg-surface-muted active:bg-surface-muted";

  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-title">Add from your USB</h2>
      <nav aria-label="USB genres" className="-mx-4 snap-x scroll-px-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <ul className="flex gap-2">
          {genres.map((g) => (
            <li key={g.genre}>
              <Link
                href={open === g.genre ? `/crates/${crateId}` : `/crates/${crateId}?usb=${encodeURIComponent(g.genre)}`}
                scroll={false}
                replace
                aria-current={open === g.genre ? "true" : undefined}
                className={`${chip} ${open === g.genre ? on : off}`}
              >
                {g.genre}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {[...byLevel].map(([level, rows]) => (
        <div key={level} className="flex flex-col gap-2">
          {level && <h3 className="text-sm font-medium text-ink-muted">{level}</h3>}
          <ul className="card-list">
            {rows.map((u) => {
              const mine = yours[u.matchKey];
              const done = u.id in added || (mine !== undefined && inSet.has(mine));
              return (
                <li key={u.id} className="flex min-h-11 items-center gap-3 py-1.5 pr-1 pl-4">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-foreground">
                      {u.artist ? `${u.artist} – ` : ""}
                      {u.title}
                    </span>
                    <span className="block truncate text-[13px] text-ink-muted">
                      {[u.bpm && `${Math.round(u.bpm)} BPM`, formatDuration(u.durationMin)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  {done ? (
                    <span className="shrink-0 px-3 text-sm text-ink-muted">✓ In crate</span>
                  ) : !mine && !u.artist.trim() ? (
                    <Link href={`/crates/add?usb=${u.id}&crate=${crateId}`} className="btn btn-ghost inline-flex min-h-11 shrink-0 px-3 text-sm">
                      Add…
                    </Link>
                  ) : (
                    <button type="button" onClick={() => add(u)} aria-label={`Add ${u.title} to this crate`} className="btn btn-ghost inline-flex min-h-11 shrink-0 px-3 text-sm font-medium text-primary">
                      + Add
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <UndoBar message={undo?.message} error={error} onUndo={undo ? () => undoAdd(undo) : undefined} />
    </section>
  );
}
