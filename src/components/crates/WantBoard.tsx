"use client";

import { useEffect, useActionState, useState, useTransition } from "react";
import { ExternalLink } from "lucide-react";
import { deleteWant, markBought, saveWant, undoBought, type WantFormState } from "@/lib/actions/crates";
import type { WantRow } from "@/lib/data/crates";
import { formatCurrency, formatDate } from "@/lib/format";
import { Sheet } from "@/components/recipes/Sheet";
import { UndoBar } from "@/components/ui/UndoBar";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Disclosure } from "@/components/Disclosure";
import { keepInput } from "@/components/people/keepInput";
import { FormError } from "./ui";

type Option = { id: string; name: string };

/** Records to buy: add one, tick it bought (optionally a Budget expense and a vinyl track), bought ones by year. */
export function WantBoard({
  items,
  categories,
  crates,
  todayKey,
}: {
  items: WantRow[];
  categories: Option[];
  crates: Option[];
  todayKey: string;
}) {
  const [state, action, pending] = useActionState<WantFormState, FormData>(saveWant, null);
  const [buying, setBuying] = useState<WantRow | null>(null);
  const [undo, setUndo] = useState<{ message: string; run: () => Promise<unknown> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  // The undo pill goes after 5 s, like Wash's.
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);
  // Only a save that worked clears the form; a failed one after it must keep what was typed.
  const [formKey, setFormKey] = useState(0);
  if (state?.ok && state.at !== formKey) setFormKey(state.at);

  const open = items.filter((w) => !w.boughtOn);
  const bought = items.filter((w) => w.boughtOn).sort((a, b) => b.boughtOn!.localeCompare(a.boughtOn!));
  const years = [...new Set(bought.map((w) => w.boughtOn!.slice(0, 4)))];
  const guessCategory = categories.find((c) => /vinyl|record|plaat|platen|muziek|music/i.test(c.name))?.id ?? "";

  return (
    <div className="flex flex-col gap-6">
      {/* A saved record clears the form (new key). */}
      <form key={formKey} onSubmit={keepInput(action)} className="card flex flex-col gap-3 p-4">
        <h2 className="font-medium">Add a record</h2>
        <div className="grid grid-cols-2 gap-3">
          <input name="artist" required maxLength={120} placeholder="Artist" aria-label="Artist" autoComplete="off" className="field" />
          <input name="title" required maxLength={160} placeholder="Title" aria-label="Title" autoComplete="off" className="field" />
          <input name="price" inputMode="decimal" placeholder="Price" aria-label="Price" className="field" />
          <input name="heardAt" maxLength={120} placeholder="Heard it where?" aria-label="Where you heard it" className="field" />
        </div>
        <input name="link" type="url" maxLength={2000} placeholder="Link (optional)" aria-label="Link" className="field" />
        <input name="note" maxLength={500} placeholder="Note (optional)" aria-label="Note" className="field" />
        <FormError error={state && !state.ok ? state.error : null} />
        <button type="submit" disabled={pending} className="btn btn-primary flex min-h-11 px-4 text-sm font-semibold">
          {pending ? "Saving…" : "Add to wantlist"}
        </button>
      </form>

      <section className="flex flex-col gap-2">
        <h2 className="section-title">Still to find ({open.length})</h2>
        {open.length === 0 ? (
          <p className="text-sm text-ink-muted">Nothing on the list. Heard something good? Add it above.</p>
        ) : (
          <ul className="card-list">
            {open.map((w) => (
              <li key={w.id} className="flex items-center gap-2 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {w.artist} <span className="text-ink-muted">–</span> {w.title}
                  </p>
                  <p className="truncate text-[13px] text-ink-muted">
                    {[w.price !== null && formatCurrency(w.price), w.heardAt && `heard at ${w.heardAt}`, w.note].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {w.link && (
                  <a href={w.link} target="_blank" rel="noopener noreferrer" aria-label="Open link" className="btn btn-ghost flex h-11 w-11 justify-center">
                    <ExternalLink size={16} />
                  </a>
                )}
                <button type="button" onClick={() => setBuying(w)} className="btn btn-outline min-h-11 px-3 text-sm">
                  Bought
                </button>
                <ConfirmButton quiet confirmLabel="Delete?" aria-label={`Delete ${w.title}`} className="min-h-11 px-3 text-sm" onConfirm={() => start(() => deleteWant(w.id))}>
                  ✕
                </ConfirmButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      {bought.length > 0 && (
        <Disclosure title={`Bought (${bought.length})`}>
          <div className="flex flex-col gap-4">
            {years.map((y) => (
              <div key={y} className="flex flex-col gap-2">
                <h3 className="text-sm font-medium text-ink-muted">{y}</h3>
                <ul className="card-list">
                  {bought
                    .filter((w) => w.boughtOn!.startsWith(y))
                    .map((w) => (
                      <li key={w.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                        <span className="min-w-0 truncate">
                          {w.artist} – {w.title}
                        </span>
                        <span className="shrink-0 text-ink-muted tabular-nums">
                          {w.price !== null && `${formatCurrency(w.price)} · `}
                          {formatDate(w.boughtOn!)}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </Disclosure>
      )}

      <Sheet open={buying !== null} onOpenChange={(o) => {
          if (o) return;
          setBuying(null);
          setError(null);
        }} title={buying ? `Bought ${buying.title}` : ""}>
        {buying && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const item = buying;
              start(async () => {
                const r = await markBought({
                  id: item.id,
                  date: String(fd.get("date") ?? ""),
                  price: String(fd.get("price") ?? ""),
                  categoryId: String(fd.get("categoryId") ?? ""),
                  addTrack: fd.get("addTrack") === "on",
                  crateId: String(fd.get("crateId") ?? ""),
                });
                if (!r.ok) return setError(r.error);
                setError(null);
                setBuying(null);
                setUndo({ message: `Bought ${item.title}`, run: () => undoBought(item.id) });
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
                <input name="price" inputMode="decimal" defaultValue={buying.price ?? ""} className="field" />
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
            <label className="flex min-h-11 items-center gap-3">
              <input name="addTrack" type="checkbox" defaultChecked className="h-5 w-5" />
              <span>Add it to my tracks (vinyl)</span>
            </label>
            {crates.length > 0 && (
              <label className="flex flex-col gap-1">
                <span className="text-sm text-ink-muted">Into crate</span>
                <select name="crateId" defaultValue="" className="field">
                  <option value="">No crate</option>
                  {crates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <FormError error={error} />
            <button type="submit" disabled={busy} className="btn btn-primary flex min-h-11 px-4 font-semibold">
              {busy ? "Saving…" : "Mark as bought"}
            </button>
          </form>
        )}
      </Sheet>

      <UndoBar
        message={undo?.message}
        error={buying ? null : error}
        onUndo={
          undo
            ? () => {
                const run = undo.run;
                setUndo(null);
                start(async () => {
                  await run();
                });
              }
            : undefined
        }
      />
    </div>
  );
}
