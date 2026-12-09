import Link from "next/link";
import type { ReactNode } from "react";
import type { TrackRow } from "@/lib/data/crates";

/** "128 · 8A · vinyl" for a track, leaving out what's unknown. */
export function trackMeta(t: Pick<TrackRow, "bpm" | "musicalKey" | "label" | "year"> & { genre?: string | null; side?: string | null }): string {
  return [t.side && `Vinyl ${t.side}`, t.genre, t.bpm && `${Math.round(t.bpm * 10) / 10} BPM`, t.musicalKey, t.label, t.year]
    .filter(Boolean)
    .join(" · ");
}

/** One track as a tappable row: artist – title, its meta underneath, `right` at the end. */
export function TrackLink({ track, right, sub }: { track: TrackRow; right?: ReactNode; sub?: ReactNode }) {
  const meta = trackMeta(track);
  return (
    <Link href={`/crates/tracks/${track.id}`} className="tap flex min-h-11 min-w-0 flex-1 items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground">
          {track.artist} <span className="text-ink-muted">–</span> {track.title}
        </span>
        {(meta || sub) && (
          <span className="block truncate text-[13px] text-ink-muted">
            {meta}
            {meta && sub ? " · " : ""}
            {sub}
          </span>
        )}
      </span>
      {right}
    </Link>
  );
}

export function SubmitButton({ pending, label }: { pending: boolean; label: string }) {
  return (
    <button type="submit" disabled={pending} className="btn btn-primary flex min-h-11 w-full px-4 py-3 text-base font-semibold">
      {pending ? "Saving…" : label}
    </button>
  );
}

export function FormError({ error }: { error: string | null | undefined }) {
  return error ? (
    <p role="alert" className="text-sm text-critical">
      {error}
    </p>
  ) : null;
}
