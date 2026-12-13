"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import type { TrackRow } from "@/lib/data/crates";
import { addToCrate, removeFromCrate, reorderCrate, setCrateItemNote } from "@/lib/actions/crates";
import { parseCamelot } from "@/lib/crates/mix";
import { UndoBar } from "@/components/ui/UndoBar";
import { TrackLink } from "./ui";

type Item = { track: TrackRow; note: string | null };
type Sort = "order" | "bpm" | "key";

const keyRank = (k: string | null) => {
  const c = parseCamelot(k);
  return c ? c.n * 2 + (c.letter === "B" ? 1 : 0) : 999;
};

/** A crate's tracks: your order (move up/down), or sorted by BPM or key; per-crate notes; add tracks you already have. */
export function CrateTracks({ crateId, items, allTracks, wanted }: { crateId: string; items: Item[]; allTracks: TrackRow[]; wanted: string[] }) {
  const [list, setList] = useOptimistic(items);
  const [sort, setSort] = useState<Sort>("order");
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [undo, setUndo] = useState<{ message: string; trackId: string; restore: { position: number; note: string | null } } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  // A throw (offline) would swap the page for the error screen; the optimistic list falls back on its own.
  const start = (fn: () => Promise<void>) =>
    startTransition(async () => {
      try {
        await fn();
      } catch {
        setError("Couldn't save that. Check your connection and try again.");
      }
    });

  // The undo pill goes after 5 s, like Wash's.
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  const shown =
    sort === "order"
      ? list
      : [...list].sort((a, b) =>
          sort === "bpm" ? (a.track.bpm ?? 999) - (b.track.bpm ?? 999) : keyRank(a.track.musicalKey) - keyRank(b.track.musicalKey),
        );

  function move(i: number, d: -1 | 1) {
    const next = [...list];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    start(async () => {
      setList(next);
      await reorderCrate(crateId, next.map((x) => x.track.id));
    });
  }

  function remove(item: Item) {
    start(async () => {
      setList(list.filter((x) => x.track.id !== item.track.id));
      const restore = await removeFromCrate(crateId, item.track.id);
      setUndo(restore && { message: `Took out ${item.track.title}`, trackId: item.track.id, restore });
    });
  }

  function add(trackId: string, restore?: { position: number; note: string | null }) {
    start(async () => {
      const r = await addToCrate(crateId, trackId, restore);
      setError(r.ok ? null : r.error);
    });
  }

  const inCrate = new Set(list.map((x) => x.track.id));
  const query = q.trim().toLowerCase();
  const candidates = query
    ? allTracks.filter((t) => !inCrate.has(t.id) && [t.artist, t.title, t.label].some((v) => v?.toLowerCase().includes(query))).slice(0, 12)
    : [];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title">
          {list.length} {list.length === 1 ? "track" : "tracks"}
        </h2>
        {list.length > 1 && (
          <div role="radiogroup" aria-label="Sort" className="flex rounded-full border border-border p-0.5 text-sm">
            {(["order", "bpm", "key"] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={sort === s}
                onClick={() => setSort(s)}
                className={`min-h-11 rounded-full px-3 ${sort === s ? "bg-primary text-primary-foreground" : "text-ink-muted"}`}
              >
                {s === "order" ? "Order" : s === "bpm" ? "BPM" : "Key"}
              </button>
            ))}
          </div>
        )}
      </div>

      {shown.length > 0 && (
        <ul className="card-list">
          {shown.map((item, i) => (
            <li key={item.track.id} className="flex flex-col">
              <div className="flex items-center">
                <TrackLink track={item.track} sub={[wanted.includes(item.track.id) && "Wanted", item.note].filter(Boolean).join(" · ") || undefined} />
                <div className="flex shrink-0 items-center pr-1">
                  <button
                    type="button"
                    onClick={() => setEditing(editing === item.track.id ? null : item.track.id)}
                    aria-label={`Note for ${item.track.title}`}
                    className="btn btn-ghost min-h-11 px-2 text-[13px]"
                  >
                    Note
                  </button>
                  {sort === "order" && (
                    <>
                      <button type="button" aria-label={`Move ${item.track.title} up`} disabled={i === 0} onClick={() => move(i, -1)} className="btn btn-ghost h-11 w-11 justify-center disabled:opacity-30">
                        <ArrowUp size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${item.track.title} down`}
                        disabled={i === shown.length - 1}
                        onClick={() => move(i, 1)}
                        className="btn btn-ghost h-11 w-11 justify-center disabled:opacity-30"
                      >
                        <ArrowDown size={16} />
                      </button>
                    </>
                  )}
                  <button type="button" aria-label={`Take ${item.track.title} out of this crate`} onClick={() => remove(item)} className="btn btn-ghost h-11 w-11 justify-center">
                    <X size={16} />
                  </button>
                </div>
              </div>
              {editing === item.track.id && (
                <form
                  className="flex gap-2 px-4 pb-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const note = String(new FormData(e.currentTarget).get("note") ?? "");
                    setEditing(null);
                    start(async () => {
                      setList(list.map((x) => (x.track.id === item.track.id ? { ...x, note: note.trim() || null } : x)));
                      await setCrateItemNote(crateId, item.track.id, note);
                    });
                  }}
                >
                  <input name="note" defaultValue={item.note ?? ""} maxLength={500} placeholder="Why it's in this crate" autoFocus className="field flex-1" />
                  <button type="submit" className="btn btn-primary min-h-11 px-4 text-sm">
                    Save
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {allTracks.length > inCrate.size && (
        <div className="flex flex-col gap-2">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a track you already have…" aria-label="Find a track to add" className="field" />
          {candidates.length > 0 && (
            <ul className="card-list">
              {candidates.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => add(t.id)} className="tap flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left">
                    <span className="min-w-0 flex-1 truncate">
                      {t.artist} – {t.title}
                    </span>
                    <span className="text-sm font-medium text-primary">Add</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <UndoBar
        message={undo?.message}
        error={error}
        onUndo={
          undo
            ? () => {
                setUndo(null);
                add(undo.trackId, undo.restore);
              }
            : undefined
        }
      />
    </section>
  );
}
