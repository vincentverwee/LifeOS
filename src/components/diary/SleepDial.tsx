"use client";

import { useEffect, useRef, useState, useTransition, type KeyboardEvent, type PointerEvent } from "react";
import { AlarmClock, BedDouble } from "lucide-react";
import { setDiaryCheckIn, setDiarySleep, type CheckInField } from "@/lib/actions/diary";
import { ENERGY, formatSleep, MOODS } from "@/lib/diary/onThisDay";
import {
  angleToMinutes,
  formatClock,
  minutesToAngle,
  pointAngle,
  sleepMinutes,
  STEP,
  wrapMinutes,
} from "@/lib/diary/sleep";
import type { DiaryRow } from "@/lib/data/diary";

// The dial's geometry, in viewBox units (320 × 320).
const C = 160;
const RING = 130; // middle of the arc's band
const BAND = 36;
const FACE = 108;
const DEFAULT_SLEEP = { bedtime: 23 * 60, wakeTime: 7 * 60 };

const at = (min: number, r: number) => {
  const a = (minutesToAngle(min) * Math.PI) / 180;
  return { x: C + r * Math.sin(a), y: C - r * Math.cos(a) };
};

function arcPath(bed: number, wake: number): string {
  const span = sleepMinutes(bed, wake);
  const s = at(bed, RING);
  const e = at(wake, RING);
  return `M ${s.x} ${s.y} A ${RING} ${RING} 0 ${span > 720 ? 1 : 0} 1 ${e.x} ${e.y}`;
}

type Drag = { target: "bed" | "wake" | "arc"; startAngle: number; bed: number; wake: number };

/**
 * The check-in as one dial, like a phone's sleep schedule: drag the bed / alarm handle (or the
 * whole arc) for last night's bedtime and wake time; in the middle, swipe the face sideways for
 * mood and the meter up or down for energy. Each saves when you let go.
 */
export function SleepDial({
  date,
  entry,
  lastSleep,
}: {
  date: string;
  entry: DiaryRow | null;
  lastSleep: { bedtime: number; wakeTime: number } | null;
}) {
  const logged = entry?.bedtime != null && entry.wakeTime != null;
  const [sleep, setSleep] = useState(
    logged ? { bedtime: entry.bedtime!, wakeTime: entry.wakeTime! } : (lastSleep ?? DEFAULT_SLEEP),
  );
  const [sleepSet, setSleepSet] = useState(logged);
  // Older days: hours only, no times.
  const [oldHours, setOldHours] = useState(logged ? null : (entry?.sleepHours ?? null));
  const [mood, setMood] = useState(entry?.mood ?? null);
  const [energy, setEnergy] = useState(entry?.energy ?? null);
  const [, start] = useTransition();

  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);

  // iOS ignores touch-action on SVG shapes: stop the page scrolling while a handle or meter is held.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const stop = (e: TouchEvent) => {
      if ((e.target as Element).closest("[data-drag]")) e.preventDefault();
    };
    el.addEventListener("touchstart", stop, { passive: false });
    return () => el.removeEventListener("touchstart", stop);
  }, []);

  function saveSleep(next: { bedtime: number; wakeTime: number } | null) {
    const formData = new FormData();
    formData.set("date", date);
    formData.set("bedtime", next ? String(next.bedtime) : "");
    formData.set("wakeTime", next ? String(next.wakeTime) : "");
    start(() => setDiarySleep(formData));
  }

  function saveCheckIn(field: CheckInField, value: number | null) {
    const formData = new FormData();
    formData.set("date", date);
    formData.set("field", field);
    formData.set("value", value === null ? "" : String(value));
    start(() => setDiaryCheckIn(formData));
  }

  function angleOf(e: PointerEvent) {
    const r = svg.current!.getBoundingClientRect();
    return pointAngle(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
  }

  function onDown(target: Drag["target"], e: PointerEvent<SVGElement>) {
    e.preventDefault();
    svg.current!.setPointerCapture(e.pointerId);
    drag.current = { target, startAngle: angleOf(e), bed: sleep.bedtime, wake: sleep.wakeTime };
  }

  function onMove(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d) return;
    const angle = angleOf(e);
    if (d.target === "bed") setSleep((s) => ({ ...s, bedtime: angleToMinutes(angle) }));
    else if (d.target === "wake") setSleep((s) => ({ ...s, wakeTime: angleToMinutes(angle) }));
    else {
      // 1° = 4 minutes; wrapping makes the jump over 0:00 harmless.
      const shift = (angle - d.startAngle) * 4;
      setSleep({ bedtime: wrapMinutes(d.bed + shift), wakeTime: wrapMinutes(d.wake + shift) });
    }
  }

  function onUp() {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (sleepSet && d.bed === sleep.bedtime && d.wake === sleep.wakeTime) return;
    setSleepSet(true);
    setOldHours(null);
    saveSleep(sleep);
  }

  function onHandleKey(which: "bedtime" | "wakeTime", e: KeyboardEvent) {
    const dir = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = { ...sleep, [which]: wrapMinutes(sleep[which] + dir * (e.shiftKey ? 15 : STEP)) };
    setSleep(next);
    setSleepSet(true);
    setOldHours(null);
    saveSleep(next);
  }

  const duration = sleepMinutes(sleep.bedtime, sleep.wakeTime);
  const bedAt = at(sleep.bedtime, RING);
  const wakeAt = at(sleep.wakeTime, RING);
  const dim = sleepSet ? "" : "opacity-40";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="grid w-full grid-cols-2 gap-3 text-center">
        <TimeLabel icon={<BedDouble size={16} aria-hidden="true" />} label="Bedtime" time={sleepSet ? formatClock(sleep.bedtime) : "–"} note="Night before" />
        <TimeLabel icon={<AlarmClock size={16} aria-hidden="true" />} label="Woke up" time={sleepSet ? formatClock(sleep.wakeTime) : "–"} note="This morning" />
      </div>

      <div ref={box} className="relative aspect-square w-full max-w-80 select-none">
        <svg
          ref={svg}
          viewBox="0 0 320 320"
          className="h-full w-full"
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <circle cx={C} cy={C} r={152} className="fill-surface-muted" />
          <circle cx={C} cy={C} r={FACE} className="fill-surface stroke-border" />
          {Array.from({ length: 96 }, (_, i) => {
            const hour = i % 4 === 0;
            const a = at(i * 15, 103);
            const b = at(i * 15, hour ? 96 : 100);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-ink-muted" strokeWidth={hour ? 1.5 : 0.75} opacity={hour ? 0.7 : 0.4} />;
          })}
          {Array.from({ length: 12 }, (_, i) => {
            const p = at(i * 120, 84);
            return (
              <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" className="fill-ink-muted text-[13px] tabular-nums">
                {i * 2}
              </text>
            );
          })}

          {duration > 0 && (
            <g className={dim}>
              <path
                d={arcPath(sleep.bedtime, sleep.wakeTime)}
                data-drag
                fill="none"
                strokeWidth={BAND}
                strokeLinecap="round"
                className="cursor-grab stroke-primary"
                style={{ touchAction: "none" }}
                onPointerDown={(e) => onDown("arc", e)}
              />
              {/* The stripes inside the band, like the screenshot's ticks. */}
              <path
                d={arcPath(sleep.bedtime, sleep.wakeTime)}
                fill="none"
                strokeWidth={14}
                strokeDasharray="1.5 4"
                className="pointer-events-none stroke-primary-foreground"
                opacity={0.35}
              />
            </g>
          )}

          <Handle at={bedAt} onPointerDown={(e) => onDown("bed", e)} onKeyDown={(e) => onHandleKey("bedtime", e)} label="Bedtime" value={sleep.bedtime} logged={sleepSet}>
            <BedDouble x={bedAt.x - 9} y={bedAt.y - 9} width={18} height={18} className="pointer-events-none text-primary" aria-hidden="true" />
          </Handle>
          <Handle at={wakeAt} onPointerDown={(e) => onDown("wake", e)} onKeyDown={(e) => onHandleKey("wakeTime", e)} label="Wake time" value={sleep.wakeTime} logged={sleepSet}>
            <AlarmClock x={wakeAt.x - 9} y={wakeAt.y - 9} width={18} height={18} className="pointer-events-none text-primary" aria-hidden="true" />
          </Handle>
        </svg>

        <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-end gap-4">
          <MoodSwipe
            mood={mood}
            onChange={setMood}
            onCommit={(m) => saveCheckIn("mood", m)}
          />
          <EnergyMeter energy={energy} onChange={setEnergy} onCommit={(v) => saveCheckIn("energy", v)} />
        </div>
      </div>

      <p className="text-center">
        {sleepSet ? (
          <span className="text-lg font-semibold text-foreground tabular-nums">{formatSleep(duration / 60)}</span>
        ) : oldHours !== null ? (
          <span className="text-sm text-ink-muted">Slept {formatSleep(oldHours)} · drag to set the times</span>
        ) : (
          <span className="text-sm text-ink-muted">Drag the arc to log last night</span>
        )}
      </p>

      {(sleepSet || oldHours !== null || mood !== null || energy !== null) && (
        <div className="-my-1 flex flex-wrap justify-center">
          {(sleepSet || oldHours !== null) && (
            <ClearButton
              onClick={() => {
                setSleepSet(false);
                setOldHours(null);
                saveSleep(null);
              }}
            >
              Clear sleep
            </ClearButton>
          )}
          {mood !== null && (
            <ClearButton
              onClick={() => {
                setMood(null);
                saveCheckIn("mood", null);
              }}
            >
              Clear mood
            </ClearButton>
          )}
          {energy !== null && (
            <ClearButton
              onClick={() => {
                setEnergy(null);
                saveCheckIn("energy", null);
              }}
            >
              Clear energy
            </ClearButton>
          )}
        </div>
      )}
    </div>
  );
}

function TimeLabel({ icon, label, time, note }: { icon: React.ReactNode; label: string; time: string; note: string }) {
  return (
    <div>
      <p className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
        <span className="text-primary">{icon}</span>
        {label}
      </p>
      <p className="text-2xl font-semibold text-foreground tabular-nums">{time}</p>
      <p className="text-xs text-ink-muted">{note}</p>
    </div>
  );
}

function Handle({
  at: p,
  onPointerDown,
  onKeyDown,
  label,
  value,
  logged,
  children,
}: {
  at: { x: number; y: number };
  onPointerDown: (e: PointerEvent<SVGElement>) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  label: string;
  value: number;
  logged: boolean;
  children: React.ReactNode;
}) {
  return (
    <g
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={1435}
      aria-valuenow={value}
      aria-valuetext={logged ? `${label} ${formatClock(value)}` : `${label} not logged`}
      data-drag
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className="group cursor-grab outline-none"
      style={{ touchAction: "none" }}
    >
      {/* 44 px hit area. */}
      <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
      <circle cx={p.x} cy={p.y} r={15} strokeWidth={3} className="fill-surface stroke-transparent group-focus-visible:stroke-ring" />
      {children}
    </g>
  );
}

/** The face in the middle: swipe sideways (or arrow keys) through the five moods; a tap on an empty one picks "Okay". */
function MoodSwipe({
  mood,
  onChange,
  onCommit,
}: {
  mood: number | null;
  onChange: (m: number) => void;
  onCommit: (m: number) => void;
}) {
  const start = useRef<{ x: number; mood: number; moved: boolean } | null>(null);
  const current = MOODS.find((m) => m.value === mood);
  const clamp = (v: number) => Math.min(5, Math.max(1, v));

  return (
    <div className="flex w-14 flex-col items-center gap-1">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Mood"
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={mood ?? undefined}
        aria-valuetext={current?.label ?? "Not logged"}
        data-drag
        style={{ touchAction: "none" }}
        className={`flex h-14 w-14 cursor-ew-resize items-center justify-center rounded-full text-4xl outline-none focus-visible:ring-2 focus-visible:ring-ring ${current ? "" : "opacity-40 grayscale"}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = { x: e.clientX, mood: mood ?? 3, moved: false };
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          const steps = Math.round((e.clientX - s.x) / 24);
          if (steps !== 0) s.moved = true;
          if (s.moved) onChange(clamp(s.mood + steps));
        }}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (!s) return;
          const next = s.moved ? clamp(s.mood + Math.round((e.clientX - s.x) / 24)) : (mood ?? 3);
          if (next === mood) return;
          onChange(next);
          onCommit(next);
        }}
        onPointerCancel={() => (start.current = null)}
        onKeyDown={(e) => {
          const dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
          if (!dir) return;
          e.preventDefault();
          const next = mood === null ? 3 : clamp(mood + dir);
          onChange(next);
          onCommit(next);
        }}
      >
        {current?.face ?? "🙂"}
      </div>
      <span className="text-xs text-ink-muted">{current?.label ?? "Mood"}</span>
    </div>
  );
}

const METER_HEIGHT = 96;

/** Energy as a volume-style pill: swipe up or down (or tap a level, or arrow keys) for 1–5. */
function EnergyMeter({
  energy,
  onChange,
  onCommit,
}: {
  energy: number | null;
  onChange: (v: number) => void;
  onCommit: (v: number) => void;
}) {
  const start = useRef<{ y: number; level: number; moved: boolean } | null>(null);
  const segment = METER_HEIGHT / 5;
  const clamp = (v: number) => Math.min(5, Math.max(1, v));

  return (
    <div className="flex w-14 flex-col items-center gap-1">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Energy"
        aria-orientation="vertical"
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={energy ?? undefined}
        aria-valuetext={energy ? ENERGY[energy - 1] : "Not logged"}
        data-drag
        style={{ touchAction: "none", height: METER_HEIGHT }}
        className="relative w-8 cursor-ns-resize overflow-hidden rounded-full border border-border bg-surface-muted outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = { y: e.clientY, level: energy ?? 0, moved: false };
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          const steps = Math.round((s.y - e.clientY) / segment);
          if (steps !== 0) s.moved = true;
          if (s.moved) onChange(clamp(s.level + steps));
        }}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (!s) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const next = s.moved
            ? clamp(s.level + Math.round((s.y - e.clientY) / segment))
            : clamp(Math.ceil((rect.bottom - e.clientY) / (rect.height / 5)));
          if (next === energy) return;
          onChange(next);
          onCommit(next);
        }}
        onPointerCancel={() => (start.current = null)}
        onKeyDown={(e) => {
          const dir = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0;
          if (!dir) return;
          e.preventDefault();
          const next = clamp((energy ?? 0) + dir);
          onChange(next);
          onCommit(next);
        }}
      >
        <div
          className="absolute inset-x-0 bottom-0 bg-primary transition-[height] duration-150"
          style={{ height: `${((energy ?? 0) / 5) * 100}%` }}
        />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="absolute inset-x-0 h-px bg-surface/60" style={{ bottom: `${i * 20}%` }} />
        ))}
      </div>
      <span className="text-xs text-ink-muted">{energy ? ENERGY[energy - 1] : "Energy"}</span>
    </div>
  );
}

function ClearButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-ghost inline-flex min-h-11 px-3 text-sm">
      {children}
    </button>
  );
}
