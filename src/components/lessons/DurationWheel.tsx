"use client";

import { useEffect, useRef, useState } from "react";

const ROW = 48;
const VISIBLE = 5; // odd, so one row sits in the middle

type ColumnProps = {
  values: number[];
  value: number;
  unit: string;
  label: string;
  onChange: (value: number) => void;
};

/** One iOS-style wheel: a snapping scroll list, the middle row is the pick. */
function Column({ values, value, unit, label, onChange }: ColumnProps) {
  const ref = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [live, setLive] = useState(() => Math.max(0, values.indexOf(value)));

  // Only on mount: afterwards the scroll position is the source of truth.
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = Math.max(0, values.indexOf(value)) * ROW;
    return () => {
      if (settle.current) clearTimeout(settle.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const indexAt = (top: number) => Math.min(values.length - 1, Math.max(0, Math.round(top / ROW)));

  function onScroll() {
    const el = ref.current;
    if (!el) return;
    setLive(indexAt(el.scrollTop));
    // shortcut: debounce instead of `scrollend`, which older iOS Safari lacks.
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => onChange(values[indexAt(el.scrollTop)]), 120);
  }

  function scrollToIndex(i: number) {
    ref.current?.scrollTo({ top: Math.min(values.length - 1, Math.max(0, i)) * ROW, behavior: "smooth" });
  }

  return (
    <div className="relative flex flex-1 items-center">
      <div
        ref={ref}
        role="spinbutton"
        aria-label={label}
        aria-valuenow={values[live]}
        aria-valuemin={values[0]}
        aria-valuemax={values[values.length - 1]}
        aria-valuetext={`${values[live]} ${unit}`}
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            scrollToIndex(live + (e.key === "ArrowDown" ? 1 : -1));
          }
        }}
        className="min-w-0 flex-1 snap-y snap-mandatory overflow-y-scroll overscroll-contain rounded-lg [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-scrollbar]:hidden"
        style={{
          height: ROW * VISIBLE,
          paddingBlock: ROW * ((VISIBLE - 1) / 2),
          maskImage: "linear-gradient(to bottom, transparent, black 35%, black 65%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 35%, black 65%, transparent)",
        }}
      >
        {values.map((v, i) => (
          <div
            key={v}
            onClick={() => scrollToIndex(i)}
            className={`flex snap-center items-center justify-end pr-[55%] font-mono text-3xl tabular-nums transition-colors ${
              i === live ? "font-semibold text-foreground" : "text-ink-muted"
            }`}
            style={{ height: ROW }}
          >
            {v}
          </div>
        ))}
      </div>
      <span className="pointer-events-none absolute left-[47%] top-1/2 -translate-y-1/2 text-base font-medium text-foreground" aria-hidden="true">
        {unit}
      </span>
    </div>
  );
}

const HOURS = Array.from({ length: 13 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

/** Hours + minutes wheels like iOS's countdown timer. `minutes` is the total. */
export function DurationWheel({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return (
    <div className="relative flex rounded-2xl border border-border bg-surface py-2">
      {/* the selection band behind the middle row */}
      <div
        className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 rounded-lg bg-surface-muted"
        style={{ height: ROW }}
        aria-hidden="true"
      />
      <Column values={HOURS} value={h} unit="hours" label="Hours" onChange={(next) => onChange(next * 60 + m)} />
      <Column values={MINUTES} value={m - (m % 5)} unit="min" label="Minutes" onChange={(next) => onChange(h * 60 + next)} />
    </div>
  );
}
