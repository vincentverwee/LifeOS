"use client";

import { useActionState } from "react";
import { saveTrack, type CratesFormState } from "@/lib/actions/crates";
import { keepInput } from "@/components/people/keepInput";
import { FormError, SubmitButton } from "./ui";

type Track = {
  id: string;
  artist: string;
  title: string;
  label: string | null;
  catalogNo: string | null;
  year: number | null;
  bpm: number | null;
  musicalKey: string | null;
  format: string;
  energy: number | null;
  link: string | null;
  notes: string | null;
};

/** Add a track (optionally straight into a crate) or edit one. Only artist and title are needed. */
export function TrackForm({
  track,
  crates = [],
  crateId,
  artists = [],
}: {
  track?: Track;
  crates?: { id: string; name: string }[];
  crateId?: string;
  artists?: string[];
}) {
  const [state, action, pending] = useActionState<CratesFormState, FormData>(saveTrack, null);
  return (
    <form onSubmit={keepInput(action)} className="flex flex-col gap-4">
      {track && <input type="hidden" name="id" value={track.id} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Artist</span>
          <input name="artist" required maxLength={120} defaultValue={track?.artist} list="crate-artists" autoComplete="off" className="field" />
          <datalist id="crate-artists">
            {artists.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Title</span>
          <input name="title" required maxLength={160} defaultValue={track?.title} autoComplete="off" className="field" />
        </label>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">BPM</span>
          <input name="bpm" inputMode="decimal" defaultValue={track?.bpm ?? ""} placeholder="128" className="field" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Key</span>
          <input name="musicalKey" maxLength={3} defaultValue={track?.musicalKey ?? ""} placeholder="8A" autoCapitalize="characters" className="field" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Energy</span>
          <select name="energy" defaultValue={track?.energy ?? ""} className="field">
            <option value="">–</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm text-ink-muted">Format</legend>
        <div className="flex gap-2">
          {["vinyl", "digital", "both"].map((f) => (
            <label key={f} className="tap flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full border border-border text-sm capitalize has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground">
              <input type="radio" name="format" value={f} defaultChecked={(track?.format ?? "vinyl") === f} className="sr-only" />
              {f}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-3 gap-3">
        <label className="col-span-2 flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Label</span>
          <input name="label" maxLength={120} defaultValue={track?.label ?? ""} className="field" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Year</span>
          <input name="year" inputMode="numeric" maxLength={4} defaultValue={track?.year ?? ""} className="field" />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Catalogue number</span>
        <input name="catalogNo" maxLength={40} defaultValue={track?.catalogNo ?? ""} className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Link (Bandcamp, YouTube, Discogs…)</span>
        <input name="link" type="url" maxLength={2000} defaultValue={track?.link ?? ""} placeholder="https://" className="field" />
      </label>
      {!track && crates.length > 0 && (
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Into crate</span>
          <select name="crateId" defaultValue={crateId ?? ""} className="field">
            <option value="">No crate yet</option>
            {crates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Notes</span>
        <textarea name="notes" rows={4} maxLength={2000} defaultValue={track?.notes ?? ""} placeholder="Drop at 2:10, mixes well out of…" className="field" />
      </label>
      <FormError error={state?.error} />
      <SubmitButton pending={pending} label={track ? "Save" : "Add track"} />
    </form>
  );
}
