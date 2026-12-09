"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, TriangleAlert, X } from "lucide-react";
import type { TrackRow } from "@/lib/data/crates";
import { setSetTracks } from "@/lib/actions/crates";
import { transitionWarning } from "@/lib/crates/mix";
import { UndoBar } from "@/components/ui/UndoBar";
import { FundDot } from "@/components/invest/FundDot";
import { TrackLink } from "./ui";

type Entry = { track: TrackRow; note: string | null };

/** A set's running order: add from your tracks (filtered by crate), move, note, and soft BPM/key warnings between neighbours. Saves on every change. */
export function SetEditor({
  setId,
  entries,
  tracks,
  crates,
  membership,
}: {
  setId: string;
  entries: Entry[];
  tracks: TrackRow[];
  crates: { id: string; name: string; color: string }[];
  membership: { crateId: string; trackId: string }[];
}) {
  const [list, setList] = useOptimistic(entries);
  const [crate, setCrate] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ message: string; list: Entry[] } | null>(null);
  const [, start] = useTransition();

  // The undo pill goes after 5 s, like Wash's.
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  function save(next: Entry[]) {
    setUndo(null);
    start(async () => {
      setList(next);
      const r = await setSetTracks(setId, next.map((e) => ({ trackId: e.track.id, note: e.note })));
      setError(r.ok ? null : r.error);
    });
  }

  function remove(i: number) {
    const before = list;
    save(list.filter((_, j) => j !== i));
    setUndo({ message: `Took out ${list[i].track.title}`, list: before });
  }

  const inCrate = crate ? new Set(membership.filter((m) => m.crateId === crate).map((m) => m.trackId)) : null;
  const query = q.trim().toLowerCase();
  const picks = tracks
    .filter((t) => (!inCrate || inCrate.has(t.id)) && (!query || [t.artist, t.title, t.label, t.musicalKey].some((v) => v?.toLowerCase().includes(query))))
    .slice(0, 30);
  const last = list[list.length - 1]?.track;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="section-title">Running order ({list.length})</h2>
        {list.length === 0 ? (
          <p className="text-sm text-ink-muted">Add tracks below, in the order you&apos;d play them.</p>
        ) : (
          <ol className="card-list">
            {list.map((e, i) => {
              const warn = i > 0 ? transitionWarning(list[i - 1].track, e.track) : null;
              return (
                <li key={`${e.track.id}-${i}`} className="flex flex-col">
                  {warn && (
                    <p className="flex items-center gap-1.5 px-4 pt-2 text-[12px] text-warning-text">
                      <TriangleAlert size={12} aria-hidden="true" /> {warn}
                    </p>
                  )}
                  <div className="flex items-center">
                    <span className="w-8 shrink-0 pl-3 text-sm text-ink-muted tabular-nums">{i + 1}</span>
                    <TrackLink track={e.track} sub={e.note ?? undefined} />
                    <div className="flex shrink-0 items-center pr-1">
                      <button type="button" onClick={() => setEditing(editing === i ? null : i)} aria-label={`Note for ${e.track.title}`} className="btn btn-ghost min-h-11 px-2 text-[13px]">
                        Note
                      </button>
                      <button type="button" aria-label={`Move ${e.track.title} up`} disabled={i === 0} onClick={() => save(swap(list, i, i - 1))} className="btn btn-ghost h-11 w-11 justify-center disabled:opacity-30">
                        <ArrowUp size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${e.track.title} down`}
                        disabled={i === list.length - 1}
                        onClick={() => save(swap(list, i, i + 1))}
                        className="btn btn-ghost h-11 w-11 justify-center disabled:opacity-30"
                      >
                        <ArrowDown size={16} />
                      </button>
                      <button type="button" aria-label={`Take ${e.track.title} out of this set`} onClick={() => remove(i)} className="btn btn-ghost h-11 w-11 justify-center">
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  {editing === i && (
                    <form
                      className="flex gap-2 px-4 pb-3"
                      onSubmit={(ev) => {
                        ev.preventDefault();
                        const note = String(new FormData(ev.currentTarget).get("note") ?? "").trim() || null;
                        setEditing(null);
                        save(list.map((x, j) => (j === i ? { ...x, note } : x)));
                      }}
                    >
                      <input name="note" defaultValue={e.note ?? ""} maxLength={300} placeholder="Mixed in on the breakdown…" autoFocus className="field flex-1" />
                      <button type="submit" className="btn btn-primary min-h-11 px-4 text-sm">
                        Save
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="section-title">Add tracks</h2>
        {crates.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={crate === null}
              onClick={() => setCrate(null)}
              className={`btn min-h-11 px-3 text-sm ${crate === null ? "btn-primary" : "btn-outline"}`}
            >
              All
            </button>
            {crates.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={crate === c.id}
                onClick={() => setCrate(c.id)}
                className={`btn inline-flex min-h-11 items-center gap-1.5 px-3 text-sm ${crate === c.id ? "btn-primary" : "btn-outline"}`}
              >
                <FundDot color={c.color} /> {c.name}
              </button>
            ))}
          </div>
        )}
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tracks" aria-label="Search tracks" className="field" />
        {picks.length === 0 ? (
          <p className="text-sm text-ink-muted">{tracks.length === 0 ? "Add some tracks to your crates first." : "No tracks match."}</p>
        ) : (
          <ul className="card-list">
            {picks.map((t) => {
              const warn = last ? transitionWarning(last, t) : null;
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => save([...list, { track: t, note: null }])} className="tap flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">
                        {t.artist} – {t.title}
                      </span>
                      <span className="block truncate text-[12px] text-ink-muted">
                        {[t.bpm && `${t.bpm} BPM`, t.musicalKey].filter(Boolean).join(" · ")}
                        {warn && <span className="text-warning-text"> · {warn}</span>}
                      </span>
                    </span>
                    <span className="text-sm font-medium text-primary">Add</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <UndoBar message={undo?.message} error={error} onUndo={undo ? () => save(undo.list) : undefined} />
    </div>
  );
}

function swap<T>(list: T[], a: number, b: number): T[] {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}
