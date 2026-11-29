"use client";

import { startTransition, useActionState, useState } from "react";
import { Sheep } from "@/components/icons/Sheep";
import { PhotoField } from "@/components/images/PhotoField";
import { addSighting, type SightingFormState } from "@/lib/actions/breeds";
import { MAX_NOTE_LENGTH, MAX_PLACE_LENGTH, sightingPhotoUrl } from "@/lib/breeds/breeds";
import type { SightingRow } from "@/lib/data/breeds";

/** An empty photo box with a faint sheep. */
export function NoPhoto() {
  return (
    <span className="flex h-full w-full items-center justify-center bg-surface-muted text-ink-muted">
      <Sheep size={36} decorative className="opacity-40" />
    </span>
  );
}

/** The photo a sighting form will send: a new one, or "remove the stored one". */
export type PhotoChoice = { photo: Blob | null; removed: boolean };

/** Adds the picked photo (or the remove flag) to a form's data before it is sent. */
export function withPhoto(formData: FormData, { photo, removed }: PhotoChoice): FormData {
  if (photo) formData.set("photo", new File([photo], "sighting", { type: photo.type }));
  else if (removed) formData.set("removePhoto", "1");
  return formData;
}

/** Date, where, note and photo: shared by "Spotted it" and editing a sighting (like People's NoteFields). */
export function SightingFields({
  sighting,
  todayKey,
  onPhoto,
  onShrinking,
}: {
  sighting?: SightingRow;
  todayKey: string;
  onPhoto: (choice: PhotoChoice) => void;
  onShrinking: (shrinking: boolean) => void;
}) {
  return (
    <>
      <div className="flex gap-2">
        <input
          name="date"
          type="date"
          required
          max={todayKey}
          defaultValue={sighting?.seenOn ?? todayKey}
          aria-label="Date"
          className="field w-44 shrink-0"
        />
        <input
          name="place"
          maxLength={MAX_PLACE_LENGTH}
          defaultValue={sighting?.place ?? ""}
          aria-label="Where"
          placeholder="Where? (optional)"
          className="field min-w-0 flex-1"
        />
      </div>
      <input name="note" maxLength={MAX_NOTE_LENGTH} defaultValue={sighting?.note ?? ""} aria-label="Note" placeholder="Note (optional)" className="field" />
      <PhotoField
        label="Your photo (optional)"
        hasExisting={Boolean(sighting?.photoId)}
        existing={
          // eslint-disable-next-line @next/next/no-img-element -- your own photo, already small
          sighting?.photoId && <img src={sightingPhotoUrl(sighting.photoId)} alt="Your photo" className="h-full w-full object-cover" />
        }
        empty={<NoPhoto />}
        onChange={(photo, removed) => onPhoto({ photo, removed })}
        onShrinking={onShrinking}
        className="h-24 w-24"
      />
    </>
  );
}

/** "Spotted it": the day (today by default), and optionally where, a note and your own photo. */
export function SightingForm({ breed, todayKey }: { breed: string; todayKey: string }) {
  const [choice, setChoice] = useState<PhotoChoice>({ photo: null, removed: false });
  const [shrinking, setShrinking] = useState(false);
  const [state, formAction, pending] = useActionState<SightingFormState, FormData>(async (prev, formData) => {
    const result = await addSighting(prev, formData);
    if (result?.ok) setChoice({ photo: null, removed: false });
    return result;
  }, null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = withPhoto(new FormData(e.currentTarget), choice);
    startTransition(() => formAction(formData));
  }

  return (
    // keyed on the last save, so the fields (and the photo box) start fresh afterwards
    <form key={state?.ok ? state.at : 0} onSubmit={submit} className="flex flex-col gap-2">
      <input type="hidden" name="breed" value={breed} />
      <SightingFields todayKey={todayKey} onPhoto={setChoice} onShrinking={setShrinking} />
      <div>
        <button type="submit" disabled={pending || shrinking} className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
          {pending ? "Saving…" : "Spotted it"}
        </button>
      </div>
      {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
    </form>
  );
}
