"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { UsbRow } from "@/lib/data/crates";
import type { DiscogsHit } from "@/lib/crates/discogs";
import { matchKey, usbLine } from "@/lib/crates/usb";

export type Lookup = { usb: UsbRow[]; discogs: DiscogsHit[]; mine: string | null; failed?: boolean };
const EMPTY: Lookup = { usb: [], discogs: [], mine: null };
// Kept apart from EMPTY so a failed check never reads as "not on your USB".
const FAILED: Lookup = { ...EMPTY, failed: true };

/** Fetches /api/crates/lookup 350 ms after the last keystroke; `null` while it's waiting. */
export function useLookup(params: Record<string, string>, enabled = true): Lookup | null {
  const query = new URLSearchParams(params).toString();
  const long = Object.values(params).join(" ").trim().length >= 3;
  const [result, setResult] = useState<{ query: string; data: Lookup } | null>(null);
  useEffect(() => {
    if (!enabled || !long) return;
    const abort = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/crates/lookup?${query}`, { signal: abort.signal })
        .then((r) => (r.ok ? r.json() : FAILED))
        .catch(() => (abort.signal.aborted ? null : FAILED))
        .then((data: Lookup | null) => data && setResult({ query, data }));
    }, 350);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [query, enabled, long]);
  if (!enabled || !long) return EMPTY;
  return result?.query === query ? result.data : null;
}

/**
 * Under the title field: whether this artist + title is on your USB or already one of your
 * tracks, and (once you type) suggestions from the USB and Discogs to fill the form with.
 */
export function TrackLookup({
  artist,
  title,
  trackId,
  showResults,
  onUsb,
  onDiscogs,
  discogsOnTap = false,
}: {
  artist: string;
  title: string;
  /** The track being edited, so it doesn't count as a duplicate of itself. */
  trackId?: string;
  showResults: boolean;
  onUsb: (u: UsbRow) => void;
  onDiscogs: (d: DiscogsHit) => void;
  /** Adding into a crate: the track is on the USB or wanted, so Discogs is only asked after "Search Discogs". */
  discogsOnTap?: boolean;
}) {
  const [askDiscogs, setAskDiscogs] = useState(!discogsOnTap);
  const data = useLookup(askDiscogs ? { artist, title } : { artist, title, discogs: "0" });
  const key = artist.trim() && title.trim() ? matchKey(artist, title) : "";
  const onUsbNow = key ? data?.usb.find((u) => u.matchKey === key) : undefined;
  const mine = data?.mine && data.mine !== trackId ? data.mine : null;
  const hits = showResults && data ? { usb: data.usb.filter((u) => u !== onUsbNow), discogs: data.discogs } : null;

  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      {key && !data && <p className="text-sm text-ink-muted">Checking your USB…</p>}
      {key && data?.failed && <p className="text-sm text-ink-muted">Couldn&apos;t check your USB right now.</p>}
      {key && data && !data.failed && (
        <p className="text-sm">
          {onUsbNow ? (
            <span className="text-foreground">✓ On your USB · {usbLine(onUsbNow)}</span>
          ) : (
            <span className="text-ink-muted">Not on your USB yet</span>
          )}
          {mine && (
            <>
              {" · "}
              <Link href={`/crates/tracks/${mine}`} className="btn-ghost underline">
                Already in your tracks →
              </Link>
            </>
          )}
        </p>
      )}
      {hits && (hits.usb.length > 0 || hits.discogs.length > 0) && (
        <ul className="card-list">
          {hits.usb.map((u) => (
            <li key={u.id}>
              <button type="button" onClick={() => onUsb(u)} className="tap flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left">
                <span aria-hidden="true" className="w-10 shrink-0 text-center text-xs font-medium text-ink-muted">
                  USB
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-foreground">
                    {u.artist ? `${u.artist} – ` : ""}
                    {u.title}
                  </span>
                  <span className="block truncate text-[13px] text-ink-muted">{usbLine(u)}</span>
                </span>
              </button>
            </li>
          ))}
          {hits.discogs.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => onDiscogs(d)} className="tap flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left">
                {d.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Discogs' own small thumbnail
                  <img src={d.thumb} alt="" width={40} height={40} loading="lazy" className="h-10 w-10 shrink-0 rounded object-cover" />
                ) : (
                  <span aria-hidden="true" className="h-10 w-10 shrink-0 rounded bg-surface-muted" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-foreground">
                    {d.artist ? `${d.artist} – ` : ""}
                    {d.release}
                  </span>
                  <span className="block truncate text-[13px] text-ink-muted">
                    {["Discogs", d.label, d.catalogNo, d.year, d.genre].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!askDiscogs && showResults && (artist + title).trim().length >= 3 && (
        <button type="button" onClick={() => setAskDiscogs(true)} className="btn btn-ghost min-h-11 self-start px-2 text-sm">
          Search Discogs
        </button>
      )}
    </div>
  );
}
