"use client";

import { useActionState, useState, useTransition } from "react";
import { Minus, Plus } from "lucide-react";
import {
  addDiaryBit,
  deleteDiaryEntry,
  saveDiaryEntry,
  setDiaryCheckIn,
  type CheckInField,
  type DiaryFormState,
} from "@/lib/actions/diary";
import { diaryBits, ENERGY, formatSleep, MAX_BIT_LENGTH, MAX_SLEEP, MOODS } from "@/lib/diary/onThisDay";
import type { DiaryRow } from "@/lib/data/diary";
import { SheepSpinner } from "@/components/icons/SheepSpinner";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

/**
 * One day of the diary: its bits so far, a quick box that adds another one to the end,
 * the check-in (mood, sleep, energy; each saved on tap), and an Edit mode that rewrites
 * the whole day (one bit per line) or deletes it.
 */
export function DiaryForm({ date, entry, placeholder }: { date: string; entry: DiaryRow | null; placeholder: string }) {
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
      <CheckIn date={date} entry={entry} />
    </div>
  );
}

/** Mood, last night's sleep and energy: each saved as soon as it's tapped (tap again to clear). */
function CheckIn({ date, entry }: { date: string; entry: DiaryRow | null }) {
  const [values, setValues] = useState({
    mood: entry?.mood ?? null,
    sleepHours: entry?.sleepHours ?? null,
    energy: entry?.energy ?? null,
  });
  const [, start] = useTransition();
  const sleep = values.sleepHours;

  function set(field: CheckInField, value: number | null) {
    setValues((v) => ({ ...v, [field]: value }));
    const formData = new FormData();
    formData.set("date", date);
    formData.set("field", field);
    formData.set("value", value === null ? "" : String(value));
    start(() => setDiaryCheckIn(formData));
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-3">
      <MoodPicker mood={values.mood} onPick={(m) => set("mood", m)} />
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-ink-muted">Slept</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => set("sleepHours", sleep! - 0.5)}
            disabled={sleep === null || sleep <= 0}
            aria-label="Half an hour less sleep"
            className="btn btn-outline flex h-11 w-11 shrink-0"
          >
            <Minus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => sleep !== null && set("sleepHours", null)}
            aria-label={sleep === null ? "Sleep not logged" : `Slept ${formatSleep(sleep)}, tap to clear`}
            className="btn btn-ghost h-11 w-16 px-0 text-center font-mono tabular-nums text-foreground"
          >
            {sleep === null ? "–" : formatSleep(sleep)}
          </button>
          <button
            type="button"
            onClick={() => set("sleepHours", sleep === null ? 7 : sleep + 0.5)}
            disabled={sleep !== null && sleep >= MAX_SLEEP}
            aria-label="Half an hour more sleep"
            className="btn btn-outline flex h-11 w-11 shrink-0"
          >
            <Plus size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-ink-muted">Energy</span>
        <div role="radiogroup" aria-label="Energy" className="flex items-end gap-1">
          {ENERGY.map((label, i) => {
            const value = i + 1;
            const on = values.energy === value;
            const filled = values.energy !== null && value <= values.energy;
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={label}
                title={label}
                onClick={() => set("energy", on ? null : value)}
                className="flex h-11 w-9 items-end justify-center"
              >
                <span
                  className={`w-5 rounded-sm ${filled ? "bg-primary" : "bg-surface-muted"}`}
                  style={{ height: `${30 + i * 15}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MoodPicker({ mood, onPick }: { mood: number | null; onPick: (mood: number | null) => void }) {
  return (
    <div role="radiogroup" aria-label="Mood" className="flex justify-between gap-1">
      {MOODS.map((m) => {
        const on = mood === m.value;
        return (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={m.label}
            title={m.label}
            onClick={() => onPick(on ? null : m.value)}
            className={`btn flex h-11 w-11 items-center justify-center text-2xl ${
              on ? "bg-primary/15 ring-2 ring-primary" : "opacity-60 grayscale hover:opacity-100 hover:grayscale-0"
            }`}
          >
            {m.face}
          </button>
        );
      })}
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
