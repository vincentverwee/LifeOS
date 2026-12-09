"use client";

import { useActionState, useRef, useState } from "react";
import { saveVinyl, type VinylFormState } from "@/lib/actions/crates";
import type { DiscogsHit } from "@/lib/crates/discogs";
import { keepInput } from "@/components/people/keepInput";
import { useLookup } from "./TrackLookup";
import { FormError, SubmitButton } from "./ui";

type Vinyl = {
  id: string;
  artist: string;
  title: string;
  label: string | null;
  catalogNo: string | null;
  year: number | null;
  link: string | null;
  price: number | null;
  heardAt: string | null;
  note: string | null;
  owned: boolean;
  discogsId: number | null;
};

/** Add a vinyl to the collection or the wantlist, or edit one. Picking a Discogs result brings label, year and the tracklist. */
export function VinylForm({ vinyl, owned }: { vinyl?: Vinyl; owned: boolean }) {
  const [state, action, pending] = useActionState<VinylFormState, FormData>(saveVinyl, null);
  const [artist, setArtist] = useState(vinyl?.artist ?? "");
  const [title, setTitle] = useState(vinyl?.title ?? "");
  const [typed, setTyped] = useState(false);
  const [picked, setPicked] = useState<{ id: number; label: string } | null>(vinyl?.discogsId ? { id: vinyl.discogsId, label: "Linked to Discogs" } : null);
  const form = useRef<HTMLFormElement>(null);
  const hits = useLookup({ kind: "vinyl", artist, title }, typed)?.discogs ?? [];

  function pick(d: DiscogsHit) {
    if (d.artist) setArtist(d.artist);
    setTitle(d.release);
    for (const [name, value] of Object.entries({ label: d.label, catalogNo: d.catalogNo, year: d.year, link: d.link })) {
      const el = form.current?.elements.namedItem(name);
      if (el instanceof HTMLInputElement && value != null) el.value = String(value);
    }
    setPicked({ id: d.id, label: [d.label, d.catalogNo, d.year].filter(Boolean).join(" · ") || "Discogs" });
    setTyped(false);
  }

  const isOwned = vinyl?.owned ?? owned;
  const change = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(e.target.value);
    setTyped(true);
  };
  return (
    <form ref={form} onSubmit={keepInput(action)} className="flex flex-col gap-4">
      {vinyl && <input type="hidden" name="id" value={vinyl.id} />}
      {!vinyl && <input type="hidden" name="owned" value={owned ? "1" : "0"} />}
      <input type="hidden" name="discogsId" value={picked?.id ?? ""} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Artist</span>
          <input name="artist" required maxLength={120} value={artist} onChange={change(setArtist)} autoComplete="off" className="field" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Record title</span>
          <input name="title" required maxLength={160} value={title} onChange={change(setTitle)} autoComplete="off" className="field" />
        </label>
      </div>

      {picked && (
        <p className="flex min-h-11 items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate">✓ {picked.label}{!vinyl?.discogsId || picked.id !== vinyl.discogsId ? " · tracklist comes along" : ""}</span>
          <button type="button" onClick={() => setPicked(null)} className="btn btn-ghost min-h-11 shrink-0 px-3">
            Unlink
          </button>
        </p>
      )}
      {typed && hits.length > 0 && (
        <ul className="card-list" aria-label="Discogs results">
          {hits.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => pick(d)} className="tap flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left">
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
                  <span className="block truncate text-[13px] text-ink-muted">{[d.label, d.catalogNo, d.year].filter(Boolean).join(" · ")}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-3 gap-3">
        <label className="col-span-2 flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Label</span>
          <input name="label" maxLength={120} defaultValue={vinyl?.label ?? ""} className="field" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Year</span>
          <input name="year" inputMode="numeric" maxLength={4} defaultValue={vinyl?.year ?? ""} className="field" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Catalogue no.</span>
          <input name="catalogNo" maxLength={40} defaultValue={vinyl?.catalogNo ?? ""} className="field" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">{isOwned ? "Paid" : "Price"}</span>
          <input name="price" inputMode="decimal" defaultValue={vinyl?.price ?? ""} className="field" />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Heard it where?</span>
        <input name="heardAt" maxLength={120} defaultValue={vinyl?.heardAt ?? ""} className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Link</span>
        <input name="link" type="url" maxLength={2000} defaultValue={vinyl?.link ?? ""} placeholder="https://" className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Note</span>
        <input name="note" maxLength={500} defaultValue={vinyl?.note ?? ""} className="field" />
      </label>
      <FormError error={state?.error} />
      <SubmitButton pending={pending} label={vinyl ? "Save" : isOwned ? "Add to collection" : "Add to wantlist"} />
    </form>
  );
}
