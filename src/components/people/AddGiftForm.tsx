"use client";

import { useActionState, useState } from "react";
import { addGift, addWish, type PeopleFormState } from "@/lib/actions/people";
import { keepInput } from "@/components/people/keepInput";

const FIELD = "field";

function SubmitButton({ pending }: { pending: boolean }) {
  return (
    <button type="submit" disabled={pending} className="btn btn-primary inline-flex min-h-11 shrink-0 px-5 text-sm font-semibold">
      {pending ? "Adding…" : "Add"}
    </button>
  );
}

/** A new gift idea (or, with `wish`, an item on your own wantlist): just the title, with the rest behind "More". */
export function AddGiftForm({ personId, wish = false }: { personId?: string; wish?: boolean }) {
  const label = wish ? "Something you'd like" : "Gift idea";
  const [more, setMore] = useState(false);
  const [key, setKey] = useState(0);
  const [state, formAction, pending] = useActionState(async (prev: PeopleFormState, formData: FormData) => {
    const result = await (wish ? addWish : addGift)(prev, formData);
    if (result?.ok) {
      setKey((k) => k + 1); // fresh, empty fields
      setMore(false);
    }
    return result;
  }, null);

  return (
    <form key={key} onSubmit={keepInput(formAction)} className="flex flex-col gap-2">
      {personId && <input type="hidden" name="personId" value={personId} />}
      <div className="flex gap-2">
        <input
          name="title"
          type="text"
          required
          maxLength={200}
          autoComplete="off"
          enterKeyHint="done"
          aria-label={label}
          placeholder={label}
          className={`${FIELD} min-w-0 flex-1`}
        />
        <SubmitButton pending={pending} />
      </div>
      {more ? (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              name="price"
              type="text"
              inputMode="decimal"
              aria-label="Price (optional)"
              placeholder="Price"
              className={`${FIELD} w-28 shrink-0`}
            />
            <input
              name={wish ? "note" : "occasion"}
              type="text"
              maxLength={wish ? 200 : 100}
              aria-label={wish ? "Note (optional)" : "Occasion (optional)"}
              placeholder={wish ? "Size, colour…" : "Birthday, Christmas…"}
              className={`${FIELD} min-w-0 flex-1`}
            />
          </div>
          <input name="link" type="url" maxLength={2000} aria-label="Link (optional)" placeholder="https://…" className={FIELD} />
        </div>
      ) : (
        <button type="button" onClick={() => setMore(true)} className="btn btn-ghost -mx-3 inline-flex min-h-11 self-start px-3 text-sm">
          {wish ? "+ Price, note, link" : "+ Price, occasion, link"}
        </button>
      )}
      {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
    </form>
  );
}
