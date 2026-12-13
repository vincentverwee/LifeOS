"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addSide, markBought, undoBought } from "@/lib/actions/crates";
import type { Side } from "@/lib/crates/discogs";
import { Sheet } from "@/components/recipes/Sheet";
import { FormError } from "./ui";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

type Option = { id: string; name: string };

/** Wantlist → collection: date, what you paid, optionally a Budget expense. */
export function BoughtButton({ id, title, price, categories, todayKey }: { id: string; title: string; price: number | null; categories: Option[]; todayKey: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const guessCategory = categories.find((c) => /vinyl|record|plaat|platen|muziek|music/i.test(c.name))?.id ?? "";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary min-h-11 px-5 font-semibold">
        Bought it
      </button>
      <Sheet
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setError(null);
        }}
        title={`Bought ${title}`}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            start(async () => {
              const r = await markBought({ id, date: String(fd.get("date") ?? ""), price: String(fd.get("price") ?? ""), categoryId: String(fd.get("categoryId") ?? "") });
              if (!r.ok) return setError(r.error);
              setOpen(false);
            });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-sm text-ink-muted">Date</span>
              <input name="date" type="date" max={todayKey} defaultValue={todayKey} required className="field" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-ink-muted">Paid</span>
              <input name="price" inputMode="decimal" defaultValue={price ?? ""} className="field" />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Log in Budget as</span>
            <select name="categoryId" defaultValue={guessCategory} className="field">
              <option value="">Don&apos;t log it</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <FormError error={error} />
          <button type="submit" disabled={busy} className="btn btn-primary flex min-h-11 px-4 font-semibold">
            {busy ? "Saving…" : "Into my collection"}
          </button>
        </form>
      </Sheet>
    </>
  );
}

/** Undoes "Bought it": back on the wantlist, its Budget expense deleted. */
export function BackToWantlist({ id, logged }: { id: string; logged: boolean }) {
  const [busy, start] = useTransition();
  return (
    <ConfirmButton
      quiet
      disabled={busy}
      onConfirm={() => start(() => undoBought(id))}
      confirmLabel={logged ? "Tap again: deletes the Budget expense" : "Tap again"}
      className="min-h-11 self-start px-3 text-sm"
    >
      {busy ? "Moving…" : logged ? "Back to wantlist (removes the Budget expense)" : "Back to wantlist"}
    </ConfirmButton>
  );
}

/** The record's sides; on an owned one each can become a track, straight into a crate. */
export function SideList({ vinylId, sides, added, crates, owned }: { vinylId: string; sides: Side[]; added: Record<string, string>; crates: Option[]; owned: boolean }) {
  const [crateId, setCrateId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <section className="flex flex-col gap-2">
      <h2 className="section-title">Tracklist</h2>
      {owned && crates.length > 0 && (
        <label className="flex items-center gap-3 text-sm">
          <span className="shrink-0 text-ink-muted">Add into</span>
          <select value={crateId} onChange={(e) => setCrateId(e.target.value)} className="field flex-1">
            <option value="">My tracks only</option>
            {crates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <ul className="card-list">
        {sides.map((s) => {
          const trackId = added[s.position];
          return (
            <li key={s.position} className="flex min-h-11 items-center gap-3 px-4 py-2">
              <span className="w-8 shrink-0 text-sm font-medium tabular-nums text-ink-muted">{s.position}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{s.title}</span>
                {(s.artist || s.duration) && <span className="block truncate text-[13px] text-ink-muted">{[s.artist, s.duration].filter(Boolean).join(" · ")}</span>}
              </span>
              {trackId ? (
                <Link href={`/crates/tracks/${trackId}`} className="btn btn-ghost min-h-11 shrink-0 px-3 text-sm">
                  ✓ Track
                </Link>
              ) : (
                owned && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      start(async () => {
                        const r = await addSide(vinylId, s.position, crateId);
                        setError(r.ok ? null : r.error);
                      })
                    }
                    className="btn btn-outline min-h-11 shrink-0 px-3 text-sm"
                    aria-label={`Add ${s.position} ${s.title} to crates`}
                  >
                    + Add
                  </button>
                )
              )}
            </li>
          );
        })}
      </ul>
      <FormError error={error} />
    </section>
  );
}
