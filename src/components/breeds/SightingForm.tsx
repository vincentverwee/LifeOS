"use client";

import { useActionState } from "react";
import { addSighting, type SightingFormState } from "@/lib/actions/breeds";
import { MAX_NOTE_LENGTH, MAX_PLACE_LENGTH } from "@/lib/breeds/breeds";

/** "Spotted it": the day (today by default), and optionally where and a note. */
export function SightingForm({ breed, todayKey }: { breed: string; todayKey: string }) {
  const [state, formAction, pending] = useActionState<SightingFormState, FormData>(addSighting, null);
  return (
    // keyed on the last save, so the fields start fresh afterwards
    <form key={state?.ok ? state.at : 0} action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="breed" value={breed} />
      <div className="flex gap-2">
        <input name="date" type="date" required max={todayKey} defaultValue={todayKey} aria-label="Date" className="field w-44 shrink-0" />
        <input name="place" maxLength={MAX_PLACE_LENGTH} aria-label="Where" placeholder="Where? (optional)" className="field min-w-0 flex-1" />
      </div>
      <input name="note" maxLength={MAX_NOTE_LENGTH} aria-label="Note" placeholder="Note (optional)" className="field" />
      <div>
        <button type="submit" disabled={pending} className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
          {pending ? "Saving…" : "Spotted it"}
        </button>
      </div>
      {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
    </form>
  );
}
