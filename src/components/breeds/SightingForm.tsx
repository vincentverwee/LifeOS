"use client";

import { startTransition, useActionState, useState } from "react";
import { Sheep } from "@/components/icons/Sheep";
import { PhotoField } from "@/components/images/PhotoField";
import { addSighting, type SightingFormState } from "@/lib/actions/breeds";
import { MAX_NOTE_LENGTH, MAX_PLACE_LENGTH } from "@/lib/breeds/breeds";

/** An empty photo box with a faint sheep. */
export function NoPhoto() {
  return (
    <span className="flex h-full w-full items-center justify-center bg-surface-muted text-ink-muted">
      <Sheep size={36} decorative className="opacity-40" />
    </span>
  );
}

/** "Spotted it": the day (today by default), and optionally where, a note and your own photo. */
export function SightingForm({ breed, todayKey }: { breed: string; todayKey: string }) {
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [shrinking, setShrinking] = useState(false);
  const [state, formAction, pending] = useActionState<SightingFormState, FormData>(async (prev, formData) => {
    const result = await addSighting(prev, formData);
    if (result?.ok) setPhoto(null);
    return result;
  }, null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    if (photo) formData.set("photo", new File([photo], "sighting", { type: photo.type }));
    startTransition(() => formAction(formData));
  }

  return (
    // keyed on the last save, so the fields (and the photo box) start fresh afterwards
    <form key={state?.ok ? state.at : 0} onSubmit={submit} className="flex flex-col gap-2">
      <input type="hidden" name="breed" value={breed} />
      <div className="flex gap-2">
        <input name="date" type="date" required max={todayKey} defaultValue={todayKey} aria-label="Date" className="field w-44 shrink-0" />
        <input name="place" maxLength={MAX_PLACE_LENGTH} aria-label="Where" placeholder="Where? (optional)" className="field min-w-0 flex-1" />
      </div>
      <input name="note" maxLength={MAX_NOTE_LENGTH} aria-label="Note" placeholder="Note (optional)" className="field" />
      <PhotoField
        label="Your photo (optional)"
        hasExisting={false}
        existing={null}
        empty={<NoPhoto />}
        onChange={(next) => setPhoto(next)}
        onShrinking={setShrinking}
        className="h-24 w-24"
      />
      <div>
        <button type="submit" disabled={pending || shrinking} className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
          {pending ? "Saving…" : "Spotted it"}
        </button>
      </div>
      {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
    </form>
  );
}
