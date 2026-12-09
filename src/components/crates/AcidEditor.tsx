"use client";

import { useEffect, useState, useTransition } from "react";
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
import { Landscape } from "./Landscape";
import { useAcidSynth } from "./useAcidSynth";

type Slot = "A" | "B";
type Lesson = { id: string; title: string; text: string; task: string };

const MUTATE_LABEL: Record<MutateAmount, string> = { 1: "Subtle", 2: "Medium", 3: "Wild" };

/**
 * The 303 editor (landscape). Two slots: A is what gets saved; B starts as a copy
 * to tweak and compare by ear (the switch waits for the end of the bar).
 * shortcut: B lives in memory only (lost on reload); store a stepsB column if that's missed.
 */
export function AcidEditor({
  id: initialId,
  initial,
  name: initialName,
  notes: initialNotes,
  crateId: initialCrate,
  crates,
  lesson,
}: {
  id: string | null;
  initial: Pattern;
  name: string;
  notes: string | null;
  crateId: string | null;
  crates: { id: string; name: string }[];
  lesson: Lesson | null;
}) {
  const router = useRouter();
  const synth = useAcidSynth();
  const [id, setId] = useState(initialId);
  const [slots, setSlots] = useState<{ A: Pattern; B: Pattern | null }>({ A: initial, B: null });
  const [active, setActive] = useState<Slot>("A");
  const [history, setHistory] = useState<{ slot: Slot; pattern: Pattern }[]>([]);
  const [blink, setBlink] = useState<number[]>([]);
  const [amount, setAmount] = useState<MutateAmount>(1);
  const [name, setName] = useState(initialName);
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [crateId, setCrateId] = useState(initialCrate ?? "");
  const [dirty, setDirty] = useState(initialId === null);
  const [status, setStatus] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(lesson !== null);
  const [paste, setPaste] = useState("");
  const [saving, start] = useTransition();

  const current = (active === "B" && slots.B) || slots.A;

  // Every edit is heard from the next step on.
  useEffect(() => {
    synth.update(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the pattern changes
  }, [current]);

  function edit(next: Pattern) {
    setHistory((h) => [...h.slice(-49), { slot: active, pattern: current }]);
    setSlots((s) => ({ ...s, [active]: next }));
    setDirty(true);
    setStatus(null);
  }

  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setSlots((s) => ({ ...s, [last.slot]: last.pattern }));
    setActive(last.slot);
  }

  function switchTo(slot: Slot) {
    const B = slots.B ?? slots.A;
    if (!slots.B) setSlots((s) => ({ ...s, B }));
    setActive(slot);
    if (synth.playing) synth.queue(slot === "A" ? slots.A : B);
  }

  function flash(changed: number[]) {
    setBlink(changed);
    setTimeout(() => setBlink([]), 900);
  }

  function save(fromB = false) {
    const A = fromB && slots.B ? slots.B : slots.A;
    if (fromB) {
      setSlots({ A, B: null });
      setActive("A");
    }
    start(async () => {
      const r = await savePattern({ id, name, notes, crateId: crateId || null, fromLesson: lesson?.id ?? null, pattern: A });
      if (!r.ok) return setStatus(r.error);
      if (!id) {
        setId(r.id);
        // Not router.replace: a new page segment would remount and stop the music.
        window.history.replaceState(null, "", `/crates/acid/${r.id}`);
      }
      setDirty(false);
      setStatus("Saved");
    });
  }

  const bpm = (d: number) => edit({ ...current, bpm: Math.min(MAX_BPM, Math.max(MIN_BPM, current.bpm + d)) });
  const iconBtn = "btn btn-ghost flex h-11 min-w-11 items-center justify-center gap-1 px-2 text-sm";

  return (
    <Landscape title="The 303 editor">
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto py-1" data-no-rail>
        {dirty ? (
          <ConfirmButton confirmLabel="Leave unsaved?" className="h-11 px-2 text-sm" onConfirm={() => router.push("/crates/acid")} aria-label="Close">
            <X size={18} />
          </ConfirmButton>
        ) : (
          <button type="button" aria-label="Close" onClick={() => router.push("/crates/acid")} className={iconBtn}>
            <X size={18} />
          </button>
        )}
        <button type="button" onClick={() => setMore(true)} className="btn btn-ghost h-11 max-w-36 truncate px-2 text-sm font-semibold">
          {name || "Untitled"}
        </button>
        <button
          type="button"
          onClick={() => (synth.playing ? synth.stop() : synth.start(current))}
          className={`btn flex h-11 min-w-14 items-center justify-center px-3 ${synth.playing ? "btn-destructive" : "btn-primary"}`}
          aria-label={synth.playing ? "Stop" : "Play"}
        >
          {synth.playing ? <Square size={18} /> : <Play size={18} />}
        </button>
        <div className="flex items-center">
          <button type="button" aria-label="Slower" onClick={() => bpm(-1)} className={iconBtn}>
            <Minus size={14} />
          </button>
          <span className="w-14 text-center text-sm tabular-nums">{current.bpm} bpm</span>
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
              className={`h-10 w-10 rounded-full text-sm font-semibold ${active === s ? "bg-primary text-primary-foreground" : "text-ink-muted"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <select
          aria-label="Root"
          value={current.root}
          onChange={(e) => {
            const root = Number(e.target.value);
            edit({ ...current, root, steps: snapPattern(current.steps, root, current.scale) });
          }}
          className="field h-11 w-auto px-2 py-0 text-sm"
        >
          {NOTE_NAMES.slice(0, 12).map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <select
          aria-label="Scale lock"
          value={current.scale}
          onChange={(e) => {
            const scale = e.target.value as ScaleName;
            edit({ ...current, scale, steps: snapPattern(current.steps, current.root, scale) });
          }}
          className="field h-11 w-auto px-2 py-0 text-sm capitalize"
        >
          {SCALE_NAMES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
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
        <button type="button" aria-label="Undo" disabled={history.length === 0} onClick={undo} className={`${iconBtn} disabled:opacity-30`}>
          <Undo2 size={18} />
        </button>
        {lesson && (
          <button type="button" onClick={() => setLessonOpen(true)} className={iconBtn}>
            Lesson
          </button>
        )}
        <span aria-live="polite" className="px-1 text-xs whitespace-nowrap text-ink-muted">
          {status}
        </span>
        <div className="ml-auto flex shrink-0 gap-1">
          {active === "B" && (
            <button type="button" disabled={saving} onClick={() => save(true)} className="btn btn-outline h-11 px-3 text-sm whitespace-nowrap">
              Keep B
            </button>
          )}
          <button type="button" disabled={saving} onClick={() => save()} className="btn btn-primary h-11 px-4 text-sm font-semibold">
            {saving ? "…" : "Save"}
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center pt-10">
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

      <div className="shrink-0 py-1">
        <Knobs pattern={current} onChange={(patch) => edit({ ...current, ...patch })} />
      </div>

      <Sheet open={more} onOpenChange={setMore} title="Pattern">
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Name</span>
            <input value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setDirty(true); }} className="field" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-ink-muted">Notes</span>
            <textarea value={notes} rows={3} maxLength={2000} onChange={(e) => { setNotes(e.target.value); setDirty(true); }} className="field" />
          </label>
          {crates.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="text-sm text-ink-muted">Crate</span>
              <select value={crateId} onChange={(e) => { setCrateId(e.target.value); setDirty(true); }} className="field">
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
              onClick={() => navigator.clipboard.writeText(patternToText(current)).then(() => setStatus("Copied"))}
              className="btn btn-outline flex min-h-11 px-4 text-sm"
            >
              Copy this pattern
            </button>
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={2} placeholder="Paste a pattern's text here" className="field" />
            <button
              type="button"
              disabled={!paste.trim()}
              onClick={() => {
                const p = textToPattern(paste);
                if (!p) return setStatus("That text isn't a pattern.");
                edit(p);
                setPaste("");
                setMore(false);
              }}
              className="btn btn-outline flex min-h-11 px-4 text-sm"
            >
              Load pasted pattern
            </button>
          </div>
          {id && (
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
    </Landscape>
  );
}
