"use client";

import { useState, useSyncExternalStore } from "react";
import type { StudyCourse, StudyTimerState } from "@/lib/lessons/types";
import { StudyEntryForm } from "@/components/lessons/StudyEntryForm";
import { StudyTimer } from "@/components/lessons/StudyTimer";

type Mode = "timer" | "countdown" | "hand";
const MODE_KEY = "lessons-log-mode";

function readStoredMode(): Mode | null {
  try {
    const value = localStorage.getItem(MODE_KEY);
    return value === "timer" || value === "countdown" || value === "hand" ? value : null;
  } catch {
    return null;
  }
}

type LogTimePanelProps = {
  periodId: string;
  startDate: string;
  endDate: string;
  courses: StudyCourse[];
  timer: StudyTimerState | null;
};

/** Log time: a running timer, a countdown, or hours typed by hand. Opens on the running one. */
export function LogTimePanel({ periodId, startDate, endDate, courses, timer }: LogTimePanelProps) {
  const stored = useSyncExternalStore(
    () => () => {},
    readStoredMode,
    () => null
  );
  const [picked, setPicked] = useState<Mode | null>(null);
  const running: Mode | null = timer ? (timer.targetMinutes ? "countdown" : "timer") : null;
  const mode: Mode = picked ?? running ?? stored ?? "hand";

  function choose(next: Mode) {
    setPicked(next);
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch {
      // private mode: just not remembered
    }
  }

  const segment = (value: Mode, label: string) => (
    <button
      type="button"
      onClick={() => choose(value)}
      aria-pressed={mode === value}
      className={`btn flex min-h-11 flex-1 px-3 text-sm ${
        mode === value ? "bg-surface text-foreground shadow-sm" : "text-ink-muted hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-1 rounded-full bg-surface-muted p-1">
        {segment("timer", running === "timer" ? "Timer ●" : "Timer")}
        {segment("countdown", running === "countdown" ? "Countdown ●" : "Countdown")}
        {segment("hand", "By hand")}
      </div>
      {mode !== "hand" ? (
        // One element for both, so the "Saved" line survives the switch when a countdown ends.
        <StudyTimer periodId={periodId} courses={courses} timer={timer} countdown={mode === "countdown"} />
      ) : (
        <StudyEntryForm periodId={periodId} startDate={startDate} endDate={endDate} courses={courses} />
      )}
    </div>
  );
}
