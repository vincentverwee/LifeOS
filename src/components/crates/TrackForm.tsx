"use client";

import { useActionState, useRef, useState } from "react";
import { saveTrack, type CratesFormState } from "@/lib/actions/crates";
import { keepInput } from "@/components/people/keepInput";
import { Disclosure } from "@/components/Disclosure";
import { TrackLookup } from "./TrackLookup";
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
  energy: number | null;
  link: string | null;
  notes: string | null;
  genre: string | null;
};

/** Add a track (optionally straight into a crate) or edit one. Only artist and title are needed; the rest folds away. */
export function TrackForm({
  track,
  defaults,
  crates = [],
  crateId,
  artists = [],
  genres = [],
}: {
  track?: Track;
  /** A new track's starting values, e.g. from a USB file. */
  defaults?: Partial<Track>;
  crates?: { id: string; name: string }[];
  crateId?: string;
  artists?: string[];
  genres?: string[];
}) {
  const [state, action, pending] = useActionState<CratesFormState, FormData>(saveTrack, null);
  const t = track ?? defaults;
  const [artist, setArtist] = useState(t?.artist ?? "");
  const [title, setTitle] = useState(t?.title ?? "");
  const [typed, setTyped] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  /** Fills the named fields that are still empty, opening More details when one in there gets filled. */
  function fill(values: Record<string, string | number | null | undefined>) {
    for (const [name, value] of Object.entries(values)) {
      const el = form.current?.elements.namedItem(name);
      if (value == null || value === "" || !(el instanceof HTMLInputElement) || el.value) continue;
      el.value = String(value);
      const details = el.closest("details");
      if (details) details.open = true;
    }
    setTyped(false);
  }

  const hasMore = !!(t && (t.bpm || t.musicalKey || t.energy || t.label || t.year || t.catalogNo || t.link));
  return (
    <form ref={form} onSubmit={keepInput(action)} className="flex flex-col gap-4">
      {track && <input type="hidden" name="id" value={track.id} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Artist</span>
          <input
            name="artist"
            required
            maxLength={120}
            value={artist}
            onChange={(e) => {
              setArtist(e.target.value);
              setTyped(true);
            }}
            list="crate-artists"
            autoComplete="off"
            className="field"
          />
          <datalist id="crate-artists">
            {artists.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Title</span>
          <input
            name="title"
            required
            maxLength={160}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setTyped(true);
            }}
            autoComplete="off"
            className="field"
          />
        </label>
      </div>
      <TrackLookup
        artist={artist}
        title={title}
        trackId={track?.id}
        showResults={typed}
        discogsOnTap={!!crateId}
        onUsb={(u) => {
          if (u.artist) setArtist(u.artist);
          setTitle(u.title);
          fill({ genre: u.genre, bpm: u.bpm });
        }}
        onDiscogs={(d) => {
          if (!artist.trim() && d.artist) setArtist(d.artist);
          fill({ label: d.label, catalogNo: d.catalogNo, year: d.year, link: d.link, genre: d.genre });
        }}
      />
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Genre</span>
        <input name="genre" maxLength={40} defaultValue={t?.genre ?? ""} list="crate-genres" autoComplete="off" placeholder="Techno" className="field" />
        <datalist id="crate-genres">
          {genres.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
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
      <Disclosure title="More details: BPM, key, label…" defaultOpen={hasMore}>
        <div className="grid grid-cols-3 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">BPM</span>
            <input name="bpm" inputMode="decimal" defaultValue={t?.bpm ?? ""} placeholder="128" className="field" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Key</span>
            <input name="musicalKey" maxLength={3} defaultValue={t?.musicalKey ?? ""} placeholder="8A" autoCapitalize="characters" className="field" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Energy</span>
            <select name="energy" defaultValue={t?.energy ?? ""} className="field">
              <option value="">–</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-2 flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Label</span>
            <input name="label" maxLength={120} defaultValue={t?.label ?? ""} className="field" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Year</span>
            <input name="year" inputMode="numeric" maxLength={4} defaultValue={t?.year ?? ""} className="field" />
          </label>
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Catalogue number</span>
          <input name="catalogNo" maxLength={40} defaultValue={t?.catalogNo ?? ""} className="field" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Link (Bandcamp, YouTube, Discogs…)</span>
          <input name="link" type="url" maxLength={2000} defaultValue={t?.link ?? ""} placeholder="https://" className="field" />
        </label>
      </Disclosure>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Notes</span>
        <textarea name="notes" rows={4} maxLength={2000} defaultValue={t?.notes ?? ""} placeholder="Drop at 2:10, mixes well out of…" className="field" />
      </label>
      <FormError error={state?.error} />
      <SubmitButton pending={pending} label={track ? "Save" : "Add track"} />
    </form>
  );
}
