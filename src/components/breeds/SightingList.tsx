"use client";

import { startTransition, useActionState, useState } from "react";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { useQuickAction } from "@/components/people/useQuickAction";
import { SightingFields, withPhoto, type PhotoChoice } from "@/components/breeds/SightingForm";
import { deleteSighting, updateSighting, type SightingFormState } from "@/lib/actions/breeds";
import { sightingPhotoUrl } from "@/lib/breeds/breeds";
import { formatDay } from "@/lib/reminders/schedule";
import type { SightingRow } from "@/lib/data/breeds";

/** One sighting: tap to edit it in place (like People's notes); Delete lives in the edit form. */
function SightingItem({ sighting, todayKey }: { sighting: SightingRow; todayKey: string }) {
  const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState<PhotoChoice>({ photo: null, removed: false });
  const [shrinking, setShrinking] = useState(false);
  const { pending, run, error } = useQuickAction();
  const [state, formAction, saving] = useActionState<SightingFormState, FormData>(async (prev, formData) => {
    const result = await updateSighting(prev, formData);
    if (result?.ok) close();
    return result;
  }, null);

  function close() {
    setEditing(false);
    setChoice({ photo: null, removed: false });
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = withPhoto(new FormData(e.currentTarget), choice);
    startTransition(() => formAction(formData));
  }

  if (editing) {
    return (
      <li className={`rounded-2xl border border-primary bg-surface p-3 ${pending ? "opacity-60" : ""}`}>
        <form onSubmit={submit} className="flex flex-col gap-2">
          <input type="hidden" name="id" value={sighting.id} />
          <SightingFields sighting={sighting} todayKey={todayKey} onPhoto={setChoice} onShrinking={setShrinking} />
          {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
          {error && <p className="text-sm text-critical">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={saving || pending || shrinking} className="btn btn-primary inline-flex min-h-11 shrink-0 px-5 text-sm font-semibold">
              {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={close} className="btn btn-ghost inline-flex min-h-11 px-4 text-sm">
              Cancel
            </button>
            <ConfirmButton
              quiet
              disabled={saving || pending}
              onConfirm={() => run(() => deleteSighting(sighting.id))}
              className="ml-auto inline-flex min-h-11 px-3 text-sm"
            >
              Delete
            </ConfirmButton>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="tap flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-3 text-left"
      >
        {sighting.photoId && (
          // eslint-disable-next-line @next/next/no-img-element -- your own photo, already small
          <img src={sightingPhotoUrl(sighting.photoId)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        )}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm text-ink-muted">
            {formatDay(sighting.seenOn)}
            {sighting.place && ` · ${sighting.place}`}
          </span>
          {sighting.note ? (
            <span className="break-words text-foreground">{sighting.note}</span>
          ) : (
            !sighting.place && <span className="text-foreground">Spotted</span>
          )}
        </span>
      </button>
    </li>
  );
}

/** Your sightings of one breed, newest first. */
export function SightingList({ sightings, todayKey }: { sightings: SightingRow[]; todayKey: string }) {
  return (
    <ul className="flex flex-col gap-2">
      {sightings.map((s) => (
        <SightingItem key={s.id} sighting={s} todayKey={todayKey} />
      ))}
    </ul>
  );
}
