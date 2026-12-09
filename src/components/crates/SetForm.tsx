"use client";

import { useActionState } from "react";
import { saveSet, type CratesFormState } from "@/lib/actions/crates";
import { keepInput } from "@/components/people/keepInput";
import { FormError, SubmitButton } from "./ui";

type DjSet = { id: string; name: string; venue: string | null; notes: string | null; playedOn: string | null };

export function SetForm({ set }: { set?: DjSet }) {
  const [state, action, pending] = useActionState<CratesFormState, FormData>(saveSet, null);
  return (
    <form onSubmit={keepInput(action)} className="flex flex-col gap-4">
      {set && <input type="hidden" name="id" value={set.id} />}
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Name</span>
        <input name="name" required maxLength={80} defaultValue={set?.name} placeholder="Friday warm-up" autoComplete="off" className="field" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Played on</span>
          <input name="playedOn" type="date" defaultValue={set?.playedOn ?? ""} className="field" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Venue</span>
          <input name="venue" maxLength={120} defaultValue={set?.venue ?? ""} className="field" />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Notes (how it went)</span>
        <textarea name="notes" rows={4} maxLength={2000} defaultValue={set?.notes ?? ""} className="field" />
      </label>
      <FormError error={state?.error} />
      <SubmitButton pending={pending} label={set ? "Save" : "Create set"} />
    </form>
  );
}
