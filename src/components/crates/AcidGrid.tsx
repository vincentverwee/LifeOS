"use client";

import { useState, type CSSProperties } from "react";
import { noteName, scaleNotes, type Gate, type ScaleName, type Step } from "@/lib/crates/acid";
import type { StepMark } from "@/lib/crates/training";

export type GridRows = { octave: boolean; accent: boolean; slide: boolean; gate: boolean };
export const ALL_ROWS: GridRows = { octave: true, accent: true, slide: true, gate: true };

const NEXT_GATE: Record<Gate, Gate> = { note: "rest", rest: "tie", tie: "note" };
const GATE_LABEL: Record<Gate, string> = { note: "♪", rest: "–", tie: "~" };
const OCT_LABEL = { [-1]: "↓", 0: "·", 1: "↑" } as const;

/** A cell's colour after Check: green right, red wrong, nothing when not scored. */
const markClass = (ok: boolean | undefined) => (ok === undefined ? "" : ok ? "ring-2 ring-good" : "ring-2 ring-critical");

/**
 * The step grid: one column per step with note, octave, accent, slide and gate.
 * Tapping a note opens a strip of the notes the scale lock allows (and plays the
 * picked one through `onPreview`). Used by the editor and by ear training.
 */
export function AcidGrid({
  steps,
  columns,
  loopLength,
  root,
  scale,
  rows = ALL_ROWS,
  current = null,
  blink = [],
  marks,
  readOnly = false,
  onChange,
  onLength,
  onPreview,
}: {
  steps: Step[];
  /** How many columns to draw (16 in the editor, the round's length in training). */
  columns: number;
  /** Where the loop ends (dims later steps); tap a step number to move it. */
  loopLength?: number;
  root: number;
  scale: ScaleName;
  rows?: GridRows;
  current?: number | null;
  /** Steps that just changed (Mutate). */
  blink?: number[];
  marks?: StepMark[];
  readOnly?: boolean;
  onChange?: (steps: Step[]) => void;
  onLength?: (length: number) => void;
  onPreview?: (step: Step) => void;
}) {
  const [picking, setPicking] = useState<number | null>(null);
  const allowed = scaleNotes(root, scale);

  const set = (i: number, patch: Partial<Step>) => {
    if (readOnly || !onChange) return;
    onChange(steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  };

  const cell = "flex h-9 w-full items-center justify-center rounded-md text-[13px] font-medium select-none transition-colors";
  const toggle = (on: boolean) => (on ? "bg-primary text-primary-foreground" : "bg-surface-muted text-ink-muted");

  return (
    <div className="relative">
      {picking !== null && (
        <div className="fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-10 flex flex-wrap justify-center gap-1 rounded-xl border border-border bg-surface p-1.5 shadow-lg landscape:absolute landscape:inset-x-0 landscape:-top-1 landscape:bottom-auto landscape:-translate-y-full">
          {allowed.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                const patch: Partial<Step> = { note: n, ...(steps[picking].gate !== "note" && { gate: "note" as const }) };
                set(picking, patch);
                onPreview?.({ ...steps[picking], ...patch });
                setPicking(null);
              }}
              className={`min-h-10 min-w-10 rounded-lg px-2 text-sm font-semibold ${
                steps[picking].note === n && steps[picking].gate === "note" ? "bg-primary text-primary-foreground" : "bg-surface-muted"
              } ${n === root || n === root + 12 ? "underline underline-offset-4" : ""}`}
            >
              {noteName(n)}
              {n === 12 && "'"}
            </button>
          ))}
          <button type="button" onClick={() => setPicking(null)} className="min-h-10 rounded-lg px-3 text-sm text-ink-muted">
            Close
          </button>
        </div>
      )}
      {/* Portrait: banks of 8 (two rows for 16 steps); landscape: every step in one row. */}
      <div
        className="grid grid-cols-[repeat(min(var(--cols),8),minmax(0,1fr))] gap-x-[3px] gap-y-3 landscape:grid-cols-[repeat(var(--cols),minmax(0,1fr))] landscape:gap-y-[3px]"
        style={{ "--cols": columns } as CSSProperties}
        data-no-rail
      >
        {Array.from({ length: columns }, (_, i) => {
          const s = steps[i];
          const m = marks?.[i];
          const off = loopLength !== undefined && i >= loopLength;
          const sounding = s.gate === "note";
          return (
            <div
              key={i}
              className={`flex min-w-0 flex-col gap-[3px] rounded-lg p-[2px] ${current === i ? "bg-primary/25" : ""} ${off ? "opacity-35" : ""} ${
                blink.includes(i) ? "animate-pulse bg-warning/30" : ""
              }`}
            >
              <button
                type="button"
                disabled={!onLength}
                onClick={() => onLength?.(i + 1)}
                aria-label={onLength ? `Loop ends at step ${i + 1}` : undefined}
                className={`h-5 text-[11px] tabular-nums ${i % 4 === 0 ? "font-bold text-foreground" : "text-ink-muted"} ${
                  loopLength === i + 1 ? "rounded bg-foreground text-background" : ""
                }`}
              >
                {i + 1}
              </button>
              <button
                type="button"
                disabled={readOnly}
                onClick={() => setPicking(picking === i ? null : i)}
                aria-label={`Step ${i + 1} note`}
                className={`${cell} h-10 text-[15px] ${sounding ? "bg-foreground text-background" : "bg-surface-muted text-ink-muted"} ${markClass(m?.pitch)}`}
              >
                {s.gate === "rest" ? "–" : s.gate === "tie" ? "~" : `${noteName(s.note)}${s.note === 12 ? "'" : ""}`}
              </button>
              {rows.octave && (
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => set(i, { octave: s.octave === 0 ? 1 : s.octave === 1 ? -1 : 0 })}
                  aria-label={`Step ${i + 1} octave`}
                  className={`${cell} ${toggle(s.octave !== 0)}`}
                >
                  {OCT_LABEL[s.octave]}
                </button>
              )}
              {rows.accent && (
                <button
                  type="button"
                  disabled={readOnly}
                  aria-pressed={s.accent}
                  onClick={() => set(i, { accent: !s.accent })}
                  aria-label={`Step ${i + 1} accent`}
                  className={`${cell} ${toggle(s.accent)} ${markClass(m?.accent)}`}
                >
                  A
                </button>
              )}
              {rows.slide && (
                <button
                  type="button"
                  disabled={readOnly}
                  aria-pressed={s.slide}
                  onClick={() => set(i, { slide: !s.slide })}
                  aria-label={`Step ${i + 1} slide`}
                  className={`${cell} ${toggle(s.slide)} ${markClass(m?.slide)}`}
                >
                  S
                </button>
              )}
              {rows.gate && (
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => {
                    let g = NEXT_GATE[s.gate];
                    if (g === "tie" && i === 0) g = "note"; // the first step has nothing to hold
                    set(i, { gate: g });
                  }}
                  aria-label={`Step ${i + 1}: ${s.gate}`}
                  className={`${cell} ${s.gate === "note" ? "bg-surface-muted" : "bg-foreground/15"} ${markClass(m?.gate)}`}
                >
                  {GATE_LABEL[s.gate]}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
