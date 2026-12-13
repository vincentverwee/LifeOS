"use client";

import { useActionState, useState, useTransition } from "react";
import { addDiaryBit, deleteDiaryEntry, saveDiaryEntry, type DiaryFormState } from "@/lib/actions/diary";
import { diaryBits, MAX_BIT_LENGTH } from "@/lib/diary/onThisDay";
import { SleepDial } from "./SleepDial";
import type { DiaryRow } from "@/lib/data/diary";
import { SheepSpinner } from "@/components/icons/SheepSpinner";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

/**
 * One day of the diary: its bits so far, a quick box that adds another one to the end,
 * the check-in dial (sleep times, mood, energy; each saved when let go), and an Edit mode that rewrites
 * the whole day (one bit per line) or deletes it.
 */
export function DiaryForm({
  date,
  entry,
  placeholder,
  lastSleep,
}: {
  date: string;
  entry: DiaryRow | null;
  placeholder: string;
  lastSleep: { bedtime: number; wakeTime: number } | null;
}) {
  const bits = entry ? diaryBits(entry.text) : [];
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      {editing && entry ? (
        <EditDay date={date} entry={entry} bits={bits} onDone={() => setEditing(false)} />
      ) : (
        <>
          {bits.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {bits.map((bit, i) => (
                <li key={i} className="flex gap-2 leading-snug text-foreground">
                  <span aria-hidden="true" className="text-ink-muted">
                    ·
                  </span>
                  <span className="min-w-0 flex-1">{bit}</span>
                </li>
              ))}
            </ul>
          )}
          <AddBit date={date} placeholder={placeholder} />
          {entry && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="btn btn-ghost -mx-3 inline-flex min-h-11 self-start px-3 text-sm"
            >
              Edit day
            </button>
          )}
        </>
      )}
      <div className="border-t border-border pt-3">
        <SleepDial date={date} entry={entry} lastSleep={lastSleep} />
      </div>
    </div>
  );
}

/** The quick box: each Add puts one more bit at the end of the day. */
function AddBit({ date, placeholder }: { date: string; placeholder: string }) {
  const [text, setText] = useState("");
  const [state, formAction, saving] = useActionState<DiaryFormState, FormData>(async (prev, formData) => {
    const result = await addDiaryBit(prev, formData);
    if (result?.ok) setText("");
    return result;
  }, null);

  const left = MAX_BIT_LENGTH - text.length;

  return (
    <>
      <form action={formAction} className="flex flex-col gap-2">
        <input type="hidden" name="date" value={date} />
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              name="text"
              required
              maxLength={MAX_BIT_LENGTH}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Add to this day"
              placeholder={placeholder}
              autoComplete="off"
              enterKeyHint="send"
              className="min-h-11 w-full field pr-10"
            />
            {left < 40 && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs tabular-nums ${left < 20 ? "text-critical" : "text-ink-muted"}`}
              >
                {left}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving || !text.trim()}
            className="btn btn-primary inline-flex min-h-11 shrink-0 px-5 text-sm font-semibold"
          >
            {saving ? "Adding…" : "Add"}
          </button>
        </div>
        {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
      </form>
    </>
  );
}

/** Rewrites the whole day, one bit per line; also where the day is deleted. */
function EditDay({ date, entry, bits, onDone }: { date: string; entry: DiaryRow; bits: string[]; onDone: () => void }) {
  const [text, setText] = useState(bits.join("\n"));
  // A day with a check-in may keep no bits at all.
  const canEmpty = entry.mood !== null || entry.sleepHours !== null || entry.energy !== null;
  const [deleting, startDelete] = useTransition();
  const [state, formAction, saving] = useActionState<DiaryFormState, FormData>(async (prev, formData) => {
    const result = await saveDiaryEntry(prev, formData);
    if (result?.ok) onDone();
    return result;
  }, null);

  function remove() {
    const formData = new FormData();
    formData.set("date", date);
    startDelete(async () => {
      await deleteDiaryEntry(formData);
      onDone();
    });
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="date" value={date} />
      <textarea
        name="text"
        rows={Math.min(10, Math.max(3, bits.length + 1))}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="This day, one bit per line"
        className="w-full field"
      />
      <p className="-mt-1 text-xs text-ink-muted">One bit per line.</p>
      {state && !state.ok && <p className="text-sm text-critical">{state.error}</p>}
      <button type="submit" disabled={saving || (!text.trim() && !canEmpty)} className="btn btn-primary flex w-full px-4 py-3 text-base font-semibold">
        {saving ? (
          <span className="inline-flex items-center justify-center gap-2">
            <SheepSpinner size={20} />
            Saving…
          </span>
        ) : (
          "Save"
        )}
      </button>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onDone} className="btn btn-ghost -ml-4 inline-flex min-h-11 px-4 text-sm">
          Cancel
        </button>
        <ConfirmButton quiet onConfirm={remove} disabled={deleting} className="-mr-4 ml-auto inline-flex min-h-11 px-4 text-sm">
          {deleting ? "Deleting…" : "Delete day"}
        </ConfirmButton>
      </div>
    </form>
  );
}
