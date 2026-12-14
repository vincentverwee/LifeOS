"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { discardStudyTimer, startStudyTimer, stopStudyTimer } from "@/lib/actions/lessons";
import type { StudyCourse, StudyTimerState } from "@/lib/lessons/types";
import {
  askTimerNotificationPermission,
  clearTimerNotification,
  showTimerNotification,
} from "@/lib/lessons/timerNotification";
import { CategoryChip } from "@/components/categories/CategoryChip";
import { SheepSpinner } from "@/components/icons/SheepSpinner";
import { formatHours } from "@/lib/format";
import { formatElapsed, useNowSeconds } from "@/components/lessons/useNowSeconds";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { DurationWheel } from "@/components/lessons/DurationWheel";

type StudyTimerProps = {
  periodId: string;
  courses: StudyCourse[];
  timer: StudyTimerState | null;
  /** Countdown mode: pick a length first; only saved once it reaches 0. */
  countdown?: boolean;
};

const LENGTH_KEY = "lessons-countdown-minutes";

function readLength(): number {
  try {
    const n = Number(localStorage.getItem(LENGTH_KEY));
    return Number.isInteger(n) && n >= 5 && n <= 720 ? n : 60;
  } catch {
    return 60;
  }
}

/** "1 h 30 min", "45 min", "2 h". */
function lengthLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

const STICKY =
  "sticky bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-30 -mx-4 bg-background/95 px-4 pt-2 pb-9 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none";

export function StudyTimer({ periodId, courses, timer, countdown = false }: StudyTimerProps) {
  const [selected, setSelected] = useState<string[]>([]);
  // Only mounted on the client in countdown mode (LogTimePanel's mode comes from localStorage).
  const [length, setLength] = useState(() => (typeof window === "undefined" ? 60 : readLength()));
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const now = useNowSeconds();

  function start() {
    setError(null);
    setSavedMessage(null);
    // Asked before any await: iOS only prompts inside the tap itself.
    const allowed = askTimerNotificationPermission();
    const names = courses.filter((c) => selected.includes(c.id)).map((c) => c.name);
    const targetMinutes = countdown ? length : null;
    if (countdown) {
      try {
        localStorage.setItem(LENGTH_KEY, String(length));
      } catch {
        // private mode: just not remembered
      }
    }
    startTransition(async () => {
      const result = await startStudyTimer({ periodId, courseIds: selected, targetMinutes });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSelected([]);
      if (await allowed) await showTimerNotification(names, new Date(), targetMinutes);
    });
  }

  function stop() {
    if (!timer) return;
    setError(null);
    const names = timer.courses.map((c) => c.name);
    startTransition(async () => {
      const result = await stopStudyTimer();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await clearTimerNotification();
      setSavedMessage(
        `${timer.targetMinutes ? "Done! " : ""}Saved ${formatHours(result.hours)}${names.length ? ` · ${names.join(", ")}` : ""}` +
          (result.movedTo ? ` · in ${result.movedTo}` : "")
      );
    });
  }

  function discard() {
    setError(null);
    startTransition(async () => {
      const result = await discardStudyTimer();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await clearTimerNotification();
    });
  }

  const started = timer ? new Date(timer.startedAt) : null;
  const elapsed = now === null || !started ? null : now - started.getTime() / 1000;
  const target = timer?.targetMinutes ? timer.targetMinutes * 60 : null;
  const done = target !== null && elapsed !== null && elapsed >= target;

  // Reaching 0 saves by itself, once per countdown (also when the page opens after it ended).
  const autoSaved = useRef<string | null>(null);
  useEffect(() => {
    if (!done || !timer || autoSaved.current === timer.startedAt) return;
    autoSaved.current = timer.startedAt;
    stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, timer?.startedAt]);

  if (timer && started && target !== null) {
    const remaining = elapsed === null ? null : Math.max(0, target - elapsed);
    const progress = remaining === null ? 0 : 1 - remaining / target;
    const ends = new Date(started.getTime() + target * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-6">
          <span className="text-sm text-ink-muted">
            {done ? "You did it!" : `${lengthLabel(timer.targetMinutes!)} · ends ${ends}`}
          </span>
          <span className="font-mono text-5xl font-semibold tabular-nums text-foreground" aria-live="off">
            {remaining === null ? "–:––:––" : formatElapsed(remaining)}
          </span>
          <div
            className="mt-1 h-2 w-full max-w-xs overflow-hidden rounded-full bg-surface-muted"
            role="progressbar"
            aria-label="Countdown"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear" style={{ width: `${progress * 100}%` }} />
          </div>
          {timer.courses.length > 0 && (
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              {timer.courses.map((c) => (
                <CategoryChip key={c.id} name={c.name} color={c.color} />
              ))}
            </div>
          )}
          {timer.courses.length > 1 && <span className="text-sm text-ink-muted">Hours split equally</span>}
        </div>

        {error && <p className="text-sm text-critical">{error}</p>}

        {done ? (
          <div className={STICKY}>
            <button
              type="button"
              onClick={stop}
              disabled={pending}
              className="btn btn-primary flex w-full px-4 py-3.5 text-base font-semibold shadow-md sm:shadow-none"
            >
              {pending ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <SheepSpinner size={20} />
                  Saving…
                </span>
              ) : (
                `Save ${lengthLabel(timer.targetMinutes!)}`
              )}
            </button>
          </div>
        ) : (
          <>
            <p className="text-center text-sm text-ink-muted">Logged when it reaches 0. Stopping early logs nothing.</p>
            <ConfirmButton
              quiet
              onConfirm={discard}
              disabled={pending}
              confirmLabel="Tap again: nothing is logged"
              className="-mx-3 inline-flex min-h-11 self-center px-3 text-sm"
            >
              Give up
            </ConfirmButton>
          </>
        )}
      </div>
    );
  }

  if (timer && started) {
    const since = started.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-6">
          <span className="text-sm text-ink-muted">Studying since {since}</span>
          <span className="font-mono text-5xl font-semibold tabular-nums text-foreground" aria-live="off">
            {elapsed === null ? "–:––:––" : formatElapsed(elapsed)}
          </span>
          {timer.courses.length > 0 && (
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              {timer.courses.map((c) => (
                <CategoryChip key={c.id} name={c.name} color={c.color} />
              ))}
            </div>
          )}
          {timer.courses.length > 1 && <span className="text-sm text-ink-muted">Hours split equally</span>}
        </div>

        {error && <p className="text-sm text-critical">{error}</p>}

        <ConfirmButton
          quiet
          onConfirm={discard}
          disabled={pending}
          confirmLabel="Tap again to discard"
          className="-mx-3 inline-flex min-h-11 self-start px-3 text-sm"
        >
          Discard timer
        </ConfirmButton>

        <div className={STICKY}>
          <button
            type="button"
            onClick={stop}
            disabled={pending}
            className="btn btn-primary flex w-full px-4 py-3.5 text-base font-semibold shadow-md sm:shadow-none"
          >
            {pending ? (
              <span className="inline-flex items-center justify-center gap-2">
                <SheepSpinner size={20} />
                Saving…
              </span>
            ) : (
              `Stop & save${elapsed !== null && elapsed >= 60 ? ` ${formatElapsed(elapsed, false)}` : ""}`
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {countdown && <DurationWheel minutes={length} onChange={setLength} />}
      <div className="flex flex-col gap-2">
        <span className="text-sm text-ink-muted">Courses{selected.length > 1 ? " — hours split equally" : ""}</span>
        {courses.length === 0 ? (
          <p className="text-sm text-ink-muted">No courses in this period yet — add them in Settings.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {courses.map((c) => (
              <CategoryChip
                key={c.id}
                name={c.name}
                color={c.color}
                selected={selected.includes(c.id)}
                onClick={() => {
                  setSavedMessage(null);
                  setSelected((prev) => (prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]));
                }}
                className="min-h-11"
              />
            ))}
          </div>
        )}
        <p className="min-h-5 text-sm text-ink-muted" aria-live="polite">
          {savedMessage ? (
            <span className="text-positive-text">✓ {savedMessage}</span>
          ) : countdown ? (
            "Logged when it reaches 0. Stopping early logs nothing."
          ) : (
            "Saved on the day you start, when you stop."
          )}
        </p>
      </div>

      {error && <p className="text-sm text-critical">{error}</p>}

      <div className={STICKY}>
        <button
          type="button"
          onClick={start}
          disabled={pending || (countdown && length < 1)}
          className="btn btn-primary flex w-full px-4 py-3.5 text-base font-semibold shadow-md sm:shadow-none"
        >
          {pending ? (
            <span className="inline-flex items-center justify-center gap-2">
              <SheepSpinner size={20} />
              Starting…
            </span>
          ) : countdown ? (
            length < 1 ? "Pick a length" : `Start ${lengthLabel(length)}`
          ) : (
            "Start timer"
          )}
        </button>
      </div>
    </div>
  );
}
