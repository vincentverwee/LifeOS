"use client";

import { useActionState, useState } from "react";
import { saveCrate, type CratesFormState } from "@/lib/actions/crates";
import { CATEGORY_COLOR_SLOTS } from "@/lib/categoryPalette";
import { FundDot } from "@/components/invest/FundDot";
import { keepInput } from "@/components/people/keepInput";
import { FormError, SubmitButton } from "./ui";

type Crate = { id: string; name: string; description: string | null; notes: string | null; color: string };

/** New crate (no `crate`) or edit one. */
export function CrateForm({ crate, nextColor = "blue" }: { crate?: Crate; nextColor?: string }) {
  const [state, action, pending] = useActionState<CratesFormState, FormData>(saveCrate, null);
  const [color, setColor] = useState(crate?.color ?? nextColor);
  return (
    <form onSubmit={keepInput(action)} className="flex flex-col gap-4">
      {crate && <input type="hidden" name="id" value={crate.id} />}
      <input type="hidden" name="color" value={color} />
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Name</span>
        <input name="name" required maxLength={60} defaultValue={crate?.name} placeholder="Warehouse acid" autoComplete="off" className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Vibe</span>
        <input name="description" maxLength={200} defaultValue={crate?.description ?? ""} placeholder="Peak time, 135+, squelchy" className="field" />
      </label>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Colour">
        {CATEGORY_COLOR_SLOTS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            aria-label={c}
            onClick={() => setColor(c)}
            className={`flex h-11 w-11 items-center justify-center rounded-full ${color === c ? "ring-2 ring-foreground" : ""}`}
          >
            <FundDot color={c} className="h-6 w-6" />
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-ink-muted">Notes</span>
        <textarea name="notes" rows={4} maxLength={2000} defaultValue={crate?.notes ?? ""} className="field" />
      </label>
      <FormError error={state?.error} />
      <SubmitButton pending={pending} label={crate ? "Save" : "Create crate"} />
    </form>
  );
}
