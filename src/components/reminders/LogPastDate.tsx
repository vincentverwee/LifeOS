"use client";

import { useActionState, type ReactNode } from "react";
import { logRoutineOn, type RoutineFormState } from "@/lib/actions/routines";
import { addDays } from "@/lib/reminders/schedule";

type LogAction = (prev: RoutineFormState, formData: FormData) => Promise<RoutineFormState>;

/**
 * "Did it on…": back-dates a log, e.g. a wash you forgot to tick. Starts on yesterday, so
 * logging the day after is one tap. `children` = extra fields (the item id, the wash load).
 */
export function LogPastDate({
  todayKey,
  children,
  action = logRoutineOn,
  label = "Did it on…",
}: {
  todayKey: string;
  children: ReactNode;
  action?: LogAction;
  label?: string;
}) {
  const [state, formAction, pending] = useActionState<RoutineFormState, FormData>(action, null);
  return (
    <form action={formAction} className="flex flex-col gap-1">
      {children}
      <label htmlFor="log-date" className="text-sm text-ink-muted">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id="log-date"
          name="doneOn"
          type="date"
          required
          defaultValue={addDays(todayKey, -1)}
          max={todayKey}
          className="min-w-0 flex-1 field"
        />
        <button type="submit" disabled={pending} className="btn btn-outline inline-flex min-h-11 px-5 text-sm">
          Log
        </button>
      </div>
      {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
      {state?.ok && <p className="text-sm text-positive-text">✓ Logged</p>}
    </form>
  );
}
