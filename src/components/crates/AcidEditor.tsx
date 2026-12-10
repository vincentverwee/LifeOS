"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dices, Minus, Play, Plus, Shuffle, Square, Undo2, X } from "lucide-react";
import {
  MAX_BPM,
  MIN_BPM,
  NOTE_NAMES,
  SCALE_NAMES,
  midiOf,
  mutate,
  patternToText,
  randomAcid,
  snapPattern,
  textToPattern,
  type MutateAmount,
  type Pattern,
  type ScaleName,
} from "@/lib/crates/acid";
import { deletePattern, savePattern } from "@/lib/actions/crates";
import { Sheet } from "@/components/recipes/Sheet";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { AcidGrid } from "./AcidGrid";
import { Knobs } from "./Knobs";
import { FullScreen } from "./FullScreen";
import { useAcidSynth } from "./useAcidSynth";
import { FormError } from "./ui";

type Slot = "A" | "B";
type Lesson = { id: string; title: string; text: string; task: string };

const MUTATE_LABEL: Record<MutateAmount, string> = { 1: "Subtle", 2: "Medium", 3: "Wild" };

/**
 * The 303 editor (portrait first, one row of 16 in landscape). Two slots: A is what gets saved; B starts as a copy
 * to tweak and compare by ear (the switch waits for the end of the bar).
 * shortcut: B lives in memory only (lost on reload); store a stepsB column if that's missed.
 */
export function AcidEditor({
  id,
  saved: initialSaved,
  initial,
  name: initialName,
  notes: initialNotes,
  crateId: initialCrate,
  crates,
  lesson,
}: {
  id: string;
  saved: boolean;
  initial: Pattern;
  name: string;
  notes: string | null;
  crateId: string | null;
  crates: { id: string; name: string }[];
  lesson: Lesson | null;
}) {
  const router = useRouter();
  const synth = useAcidSynth();
  const [saved, setSaved] = useState(initialSaved);
  const [slots, setSlots] = useState<{ A: Pattern; B: Pattern | null }>({ A: initial, B: null });
  const [active, setActive] = useState<Slot>("A");
  const [history, setHistory] = useState<{ slot: Slot; pattern: Pattern; knob?: string }[]>([]);
  const [blink, setBlink] = useState<number[]>([]);
  const [amount, setAmount] = useState<MutateAmount>(1);
  const [name, setName] = useState(initialName);
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [crateId, setCrateId] = useState(initialCrate ?? "");
  const [dirty, setDirty] = useState(!initialSaved);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  // Landscape only: the bottom row shows tools or knobs, each with the full width.
  const [panel, setPanel] = useState<"tools" | "sound">("sound");
  // Only when starting a lesson; a saved lesson pattern opens straight to the grid (the Lesson button still shows it).
  const [lessonOpen, setLessonOpen] = useState(lesson !== null && !initialSaved);
  const [paste, setPaste] = useState("");
  const [saving, start] = useTransition();

  const current = (active === "B" && slots.B) || slots.A;

  // Back gesture / back button: an extra history entry of this page, so going back lands here
  // first; with unsaved changes we step forward again and ask. Reload/close: beforeunload.
  const [asking, setAsking] = useState(false);
  const dirtyRef = useRef(dirty);
  const guard = useRef(true);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  useEffect(() => {
    if (!window.history.state?.acidGuard) window.history.pushState({ acidGuard: true }, ""); // Next copies its own state in
    const onPop = (e: PopStateEvent) => {
      if (!guard.current || e.state?.acidGuard) return;
      if (!dirtyRef.current) {
        guard.current = false;
        window.history.back();
        return;
      }
      window.history.forward();
      setAsking(true);
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, []);
  function leaveBack() {
    guard.current = false;
    setAsking(false);
    window.history.go(-2);
  }

  // Bumped on every change, so a save that finishes after another edit doesn't mark it saved.
  const version = useRef(0);
  function markDirty() {
    version.current++;
    setDirty(true);
    setStatus(null);
    setError(null);
  }

  // Edits are heard from the next step on (called here, not in an effect on `current`, which would
  // also fire on an A/B switch and cancel the queued switch at the end of the bar).
  /** `knob`: a drag of the same knob is one undo step, not one per pixel. */
  function edit(next: Pattern, knob?: string) {
    setHistory((h) => {
      const top = h[h.length - 1];
      if (knob && top?.knob === knob && top.slot === active) return h;
      return [...h.slice(-49), { slot: active, pattern: current, knob }];
    });
    setSlots((s) => ({ ...s, [active]: next }));
    synth.update(next);
    markDirty();
  }

  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setSlots((s) => ({ ...s, [last.slot]: last.pattern }));
    setActive(last.slot);
    synth.update(last.pattern);
    markDirty();
  }

  function switchTo(slot: Slot) {
    const B = slots.B ?? slots.A;
    if (!slots.B) setSlots((s) => ({ ...s, B }));
    setActive(slot);
    if (synth.playing) synth.queue(slot === "A" ? slots.A : B);
  }

  const blinkTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function flash(changed: number[]) {
    setBlink(changed);
    clearTimeout(blinkTimer.current);
    blinkTimer.current = setTimeout(() => setBlink([]), 900);
  }

  function save(fromB = false) {
    const A = fromB && slots.B ? slots.B : slots.A;
    if (fromB) {
      setSlots({ A, B: null });
      setActive("A");
    }
    const asOf = version.current;
    start(async () => {
      const r = await savePattern({ id, name, notes, crateId: crateId || null, fromLesson: lesson?.id ?? null, pattern: A });
      if (!r.ok) return setError(r.error);
      setSaved(true);
      if (version.current !== asOf) return;
      setDirty(false);
      setStatus("Saved");
    });
  }

  const bpm = (d: number) => edit({ ...current, bpm: Math.min(MAX_BPM, Math.max(MIN_BPM, current.bpm + d)) });
  const iconBtn = "btn btn-ghost flex h-11 min-w-11 items-center justify-center gap-1 px-2 text-sm";
  const undoButton = (
    <button type="button" aria-label="Undo" disabled={history.length === 0} onClick={undo} className={`${iconBtn} disabled:opacity-30`}>
      <Undo2 size={18} />
    </button>
  );

  return (
    <FullScreen>
      {/* Portrait: name + Save, then the transport on its own row; landscape: one row. */}
      <div className="flex shrink-0 flex-wrap items-center gap-1 py-1 landscape:flex-nowrap" data-no-rail>
        {dirty ? (
          <ConfirmButton quiet confirmLabel="Leave unsaved?" className="h-11 min-w-11 px-2 text-sm" onConfirm={() => router.push("/crates/acid")} aria-label="Close">
            <X size={18} />
          </ConfirmButton>
        ) : (
          <button type="button" aria-label="Close" onClick={() => router.push("/crates/acid")} className={iconBtn}>
            <X size={18} />
          </button>
        )}
        <button
          type="button"
          onClick={() => setMore(true)}
          className="btn btn-ghost h-11 min-w-0 flex-1 truncate px-2 text-left text-sm font-semibold landscape:max-w-36 landscape:flex-none"
        >
          {name || "Untitled"}
        </button>
        <div className="flex shrink-0 items-center gap-1 landscape:order-last landscape:ml-auto">
          <span aria-live="polite" className="px-1 text-xs whitespace-nowrap text-ink-muted">
            {status}
          </span>
          {active === "B" && (
            <button type="button" disabled={saving} onClick={() => save(true)} className="btn btn-outline h-11 px-3 text-sm whitespace-nowrap">
              Keep B
            </button>
          )}
          <button type="button" disabled={saving} onClick={() => save()} className="btn btn-primary h-11 px-4 text-sm font-semibold">
            {saving ? "…" : "Save"}
          </button>
        </div>
        <div className="order-last flex basis-full items-center justify-between gap-2 landscape:order-none landscape:basis-auto landscape:justify-start">
          <button
            type="button"
            onClick={() => (synth.playing ? synth.stop() : synth.start(current))}
            className={`btn flex h-12 min-w-20 items-center justify-center px-5 landscape:h-11 landscape:min-w-14 landscape:px-3 ${synth.playing ? "btn-destructive" : "btn-primary"}`}
            aria-label={synth.playing ? "Stop" : "Play"}
          >
            {synth.playing ? <Square size={20} /> : <Play size={20} />}
          </button>
          <div className="flex items-center">
            <button type="button" aria-label="Slower" onClick={() => bpm(-1)} className={iconBtn}>
              <Minus size={14} />
            </button>
            <span className="w-16 text-center text-sm whitespace-nowrap tabular-nums">{current.bpm} bpm</span>
            <button type="button" aria-label="Faster" onClick={() => bpm(1)} className={iconBtn}>
              <Plus size={14} />
            </button>
          </div>
          <div className="flex rounded-full border border-border p-0.5" role="radiogroup" aria-label="A/B slot">
            {(["A", "B"] as Slot[]).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={active === s}
                onClick={() => switchTo(s)}
                className={`h-11 w-11 rounded-full text-sm font-semibold ${active === s ? "bg-primary text-primary-foreground" : "text-ink-muted"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {asking && (
        <div role="alert" className="flex shrink-0 items-center gap-2 px-2 text-sm">
          <span className="min-w-0 flex-1">Leave without saving?</span>
          <button type="button" onClick={() => setAsking(false)} className="btn btn-ghost min-h-11 px-3 text-sm">
            Stay
          </button>
          <button type="button" onClick={leaveBack} className="btn btn-danger min-h-11 px-3 text-sm">
            Leave
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="shrink-0 px-2 text-sm text-critical">
          {error}
        </p>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto py-2">
        <div className="my-auto">
          <AcidGrid
            steps={current.steps}
            columns={16}
            loopLength={current.length}
            root={current.root}
            scale={current.scale}
            current={synth.step}
            blink={blink}
            onChange={(steps) => edit({ ...current, steps })}
            onLength={(length) => edit({ ...current, length })}
            onPreview={(s) => {
              if (!synth.playing) synth.playNote(midiOf(s));
            }}
          />
        </div>
      </div>

      {/* Tools and knobs under the thumb: both in portrait, one at a time (full width) in landscape. */}
      <div className="flex shrink-0 flex-col gap-2 py-1 landscape:flex-row landscape:items-center landscape:gap-3">
        {/* Undo stays in reach in landscape whichever panel shows. */}
        <div className="hidden shrink-0 items-center gap-1 landscape:flex" data-no-rail>
          {undoButton}
        <div className="flex rounded-full border border-border p-0.5" role="radiogroup" aria-label="Bottom panel">
          {(["tools", "sound"] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={panel === p}
              onClick={() => setPanel(p)}
              className={`h-11 rounded-full px-3 text-sm font-semibold capitalize ${panel === p ? "bg-primary text-primary-foreground" : "text-ink-muted"}`}
            >
              {p}
            </button>
          ))}
        </div>
        </div>
        <div className={`flex flex-wrap items-center gap-1 landscape:flex-1 landscape:flex-nowrap ${panel === "tools" ? "" : "landscape:hidden"}`} data-no-rail>
          <span className="contents landscape:hidden">{undoButton}</span>
          <button
            type="button"
            onClick={() => {
              const r = mutate(current, amount, Date.now());
              edit(r.pattern);
              flash(r.changed);
            }}
            className={iconBtn}
          >
            <Shuffle size={16} /> Mutate
          </button>
          <select aria-label="How much to mutate" value={amount} onChange={(e) => setAmount(Number(e.target.value) as MutateAmount)} className="field h-11 w-auto px-2 py-0 text-sm">
            {([1, 2, 3] as MutateAmount[]).map((a) => (
              <option key={a} value={a}>
                {MUTATE_LABEL[a]}
              </option>
            ))}
          </select>
          <button type="button" aria-label="Randomise" onClick={() => edit(randomAcid(Date.now(), current))} className={iconBtn}>
            <Dices size={18} />
          </button>
          <button type="button" onClick={() => setKeyOpen(true)} className={`${iconBtn} capitalize`} aria-label="Key and scale lock">
            {NOTE_NAMES[current.root]} {current.scale}
          </button>
          {lesson && (
            <button type="button" onClick={() => setLessonOpen(true)} className={iconBtn}>
              Lesson
            </button>
          )}
        </div>
        <div className={`min-w-0 landscape:flex-1 ${panel === "sound" ? "" : "landscape:hidden"}`}>
          <Knobs pattern={current} onChange={(patch) => edit({ ...current, ...patch }, Object.keys(patch)[0])} />
        </div>
      </div>

      <Sheet open={keyOpen} onOpenChange={setKeyOpen} title="Key">
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Root</span>
            <select
              value={current.root}
              onChange={(e) => {
                const root = Number(e.target.value);
                edit({ ...current, root, steps: snapPattern(current.steps, root, current.scale) });
              }}
              className="field"
            >
              {NOTE_NAMES.slice(0, 12).map((n, i) => (
                <option key={n} value={i}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Scale lock (notes snap to it)</span>
            <select
              value={current.scale}
              onChange={(e) => {
                const scale = e.target.value as ScaleName;
                edit({ ...current, scale, steps: snapPattern(current.steps, current.root, scale) });
              }}
              className="field capitalize"
            >
              {SCALE_NAMES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => setKeyOpen(false)} className="btn btn-primary flex min-h-11 px-4 font-semibold">
            Done
          </button>
        </div>
      </Sheet>

      <Sheet open={more} onOpenChange={setMore} title="Pattern">
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Name</span>
            <input value={name} maxLength={60} onChange={(e) => { setName(e.target.value); markDirty(); }} className="field" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Notes</span>
            <textarea value={notes} rows={3} maxLength={2000} onChange={(e) => { setNotes(e.target.value); markDirty(); }} className="field" />
          </label>
          {crates.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="text-sm text-ink-muted">Crate</span>
              <select value={crateId} onChange={(e) => { setCrateId(e.target.value); markDirty(); }} className="field">
                <option value="">None</option>
                {crates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="flex flex-col gap-2">
            <span className="text-sm text-ink-muted">Share as text</span>
            <button
              type="button"
              onClick={() =>
                navigator.clipboard.writeText(patternToText(current)).then(
                  () => setStatus("Copied"),
                  () => setError("Couldn't copy here; select the text by hand."),
                )
              }
              className="btn btn-outline flex min-h-11 px-4 text-sm"
            >
              Copy this pattern
            </button>
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={2} placeholder="Paste a pattern's text here" className="field" />
            {/* the line under the header is hidden behind this sheet */}
            <FormError error={error} />
            <button
              type="button"
              disabled={!paste.trim()}
              onClick={() => {
                const p = textToPattern(paste);
                if (!p) return setError("That text isn't a pattern.");
                edit(p);
                setPaste("");
                setMore(false);
              }}
              className="btn btn-outline flex min-h-11 px-4 text-sm"
            >
              Load pasted pattern
            </button>
          </div>
          {saved && (
            <ConfirmButton
              className="flex min-h-11 w-full px-4 text-sm"
              onConfirm={() =>
                start(async () => {
                  await deletePattern(id);
                  router.push("/crates/acid");
                })
              }
            >
              Delete pattern
            </ConfirmButton>
          )}
        </div>
      </Sheet>

      {lesson && (
        <Sheet open={lessonOpen} onOpenChange={setLessonOpen} title={lesson.title}>
          <div className="flex flex-col gap-3 text-sm">
            <p>{lesson.text}</p>
            <p className="rounded-xl bg-surface-muted p-3">
              <span className="font-semibold">Try this: </span>
              {lesson.task}
            </p>
            <p className="text-ink-muted">Save a pattern from this lesson to tick it off.</p>
            <button type="button" onClick={() => setLessonOpen(false)} className="btn btn-primary flex min-h-11 px-4 font-semibold">
              Let&apos;s go
            </button>
          </div>
        </Sheet>
      )}
    </FullScreen>
  );
}
