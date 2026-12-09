"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  cutoffHz,
  decaySeconds,
  envOctaves,
  freqOf,
  midiOf,
  resonanceQ,
  stepSeconds,
  type Pattern,
} from "@/lib/crates/acid";

/** How far ahead steps are scheduled, and how often the scheduler wakes (the usual Web Audio lookahead). */
const LOOKAHEAD = 0.1;
const TICK_MS = 25;
/** Slide glide time. */
const GLIDE = 0.06;

type Voice = {
  ctx: AudioContext;
  osc: OscillatorNode;
  filter: BiquadFilterNode;
  amp: GainNode;
  master: GainNode;
  drone: { osc: OscillatorNode; gain: GainNode } | null;
  /** Pitch of the last scheduled note: a slide glides from here (osc.frequency.value is "now", up to LOOKAHEAD early). */
  lastFreq: number;
};

function driveCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i / (curve.length - 1)) * 2 - 1) * 1.8);
  return curve;
}

/**
 * A mono 303-style voice on Web Audio: saw/square → resonant low-pass → amp → a
 * little drive. The AudioContext is made on the first tap (iOS needs that).
 * `update` changes the playing pattern at once (knobs, edits); `queue` switches at
 * the next bar (A/B). `start(p, loops)` plays forever or `loops` times.
 */
export function useAcidSynth() {
  const voice = useRef<Voice | null>(null);
  const pattern = useRef<Pattern | null>(null);
  const pending = useRef<Pattern | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const raf = useRef<number | null>(null);
  const queue = useRef<{ i: number; t: number }[]>([]);
  const pos = useRef({ i: 0, grid: 0, loopsLeft: Infinity, endAt: 0 });
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  const [droning, setDroning] = useState(false);

  const ensure = useCallback((): Voice => {
    if (voice.current) {
      // not only "suspended": iOS leaves it "interrupted" after a call or Siri
      if (voice.current.ctx.state !== "running") void voice.current.ctx.resume();
      return voice.current;
    }
    // iOS: without this the silent switch mutes Web Audio (Safari 17+).
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    const amp = ctx.createGain();
    amp.gain.value = 0;
    const drive = ctx.createWaveShaper();
    drive.curve = driveCurve();
    const master = ctx.createGain();
    master.gain.value = 0.35;
    osc.connect(filter).connect(amp).connect(drive).connect(master).connect(ctx.destination);
    osc.start();
    voice.current = { ctx, osc, filter, amp, master, drone: null, lastFreq: 0 };
    return voice.current;
  }, []);

  /** Schedules step i of `p` at time t. */
  const scheduleStep = useCallback((v: Voice, p: Pattern, i: number, t: number) => {
    const s = p.steps[i];
    const prev = p.steps[(i - 1 + p.length) % p.length];
    const next = p.steps[(i + 1) % p.length];
    const dur = stepSeconds(p.bpm);
    v.osc.type = p.wave === "square" ? "square" : "sawtooth";
    v.filter.Q.setValueAtTime(resonanceQ(p.resonance), t);
    const base = cutoffHz(p.cutoff);

    if (s.gate === "rest" || (s.gate === "tie" && i === 0)) {
      v.amp.gain.cancelScheduledValues(t);
      v.amp.gain.setTargetAtTime(0, t, 0.004);
      return;
    }
    const held = s.slide || next.gate === "tie";
    if (s.gate === "note") {
      const f = freqOf(midiOf(s));
      // Sliding in from a sounding step: glide, keep the envelope going.
      const slideIn = prev.slide && prev.gate !== "rest" && i > 0;
      v.osc.frequency.cancelScheduledValues(t);
      if (slideIn && v.lastFreq) {
        v.osc.frequency.setValueAtTime(v.lastFreq, t);
        v.osc.frequency.linearRampToValueAtTime(f, t + GLIDE);
      } else {
        v.osc.frequency.setValueAtTime(f, t);
        const acc = s.accent ? p.accent / 100 : 0;
        const level = 0.55 + acc * 0.45;
        v.amp.gain.cancelScheduledValues(t);
        v.amp.gain.setValueAtTime(0, t);
        v.amp.gain.linearRampToValueAtTime(level, t + 0.003);
        const peak = Math.min(16000, base * 2 ** (envOctaves(p.envMod) * (1 + acc * 0.6)));
        const fall = decaySeconds(p.decay) * (s.accent ? 0.5 : 1);
        v.filter.frequency.cancelScheduledValues(t);
        v.filter.frequency.setValueAtTime(peak, t);
        v.filter.frequency.setTargetAtTime(base, t + 0.003, fall / 3);
      }
      v.lastFreq = f;
    }
    if (!held) v.amp.gain.setTargetAtTime(0, t + dur * 0.55, 0.008);
  }, []);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    if (raf.current) cancelAnimationFrame(raf.current);
    timer.current = null;
    raf.current = null;
    queue.current = [];
    pending.current = null;
    const v = voice.current;
    if (v) {
      v.amp.gain.cancelScheduledValues(v.ctx.currentTime);
      v.amp.gain.setTargetAtTime(0, v.ctx.currentTime, 0.01);
    }
    setPlaying(false);
    setStep(null);
  }, []);

  const start = useCallback(
    (p: Pattern, loops = Infinity) => {
      stop();
      const v = ensure();
      pattern.current = p;
      pos.current = { i: 0, grid: v.ctx.currentTime + 0.05, loopsLeft: loops, endAt: Infinity };
      const tick = () => {
        const now = v.ctx.currentTime;
        while (pos.current.grid < now + LOOKAHEAD && pos.current.endAt === Infinity) {
          const cur = pattern.current!;
          const { grid } = pos.current;
          const i = pos.current.i < cur.length ? pos.current.i : 0; // the loop was shortened past the playhead
          const t = grid + (i % 2 === 1 ? (cur.swing / 100) * stepSeconds(cur.bpm) * 0.5 : 0);
          scheduleStep(v, cur, i, t);
          queue.current.push({ i, t });
          pos.current.grid += stepSeconds(cur.bpm);
          pos.current.i = i + 1;
          if (pos.current.i >= cur.length) {
            pos.current.i = 0;
            if (pending.current) {
              pattern.current = pending.current;
              pending.current = null;
            }
            if (--pos.current.loopsLeft <= 0) pos.current.endAt = pos.current.grid;
          }
        }
        if (now > pos.current.endAt) stop();
      };
      tick();
      timer.current = setInterval(tick, TICK_MS);
      const draw = () => {
        const now = v.ctx.currentTime;
        let current: number | null = null;
        while (queue.current.length && queue.current[0].t <= now) current = queue.current.shift()!.i;
        if (current !== null) setStep(current);
        raf.current = requestAnimationFrame(draw);
      };
      raf.current = requestAnimationFrame(draw);
      setPlaying(true);
    },
    [ensure, scheduleStep, stop],
  );

  /** Takes effect from the next step (an edit wins over a queued A/B switch). */
  const update = useCallback((p: Pattern) => {
    pattern.current = p;
    pending.current = null;
  }, []);

  /** Switch at the end of the bar, so A/B comparisons keep time. */
  const queueNext = useCallback((p: Pattern) => {
    pending.current = p;
  }, []);

  /** One note to hear a pitch (picking a note, the root button). */
  const playNote = useCallback(
    (midi: number) => {
      const v = ensure();
      const t = v.ctx.currentTime;
      const lp = v.ctx.createBiquadFilter();
      lp.frequency.value = 3000;
      const g = v.ctx.createGain();
      // As loud as the driven line, held a moment: a 2nd-octave note is faint on phone speakers.
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + 0.01);
      g.gain.setValueAtTime(1, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      lp.connect(g).connect(v.master);
      // the same note an octave up, softer, so small speakers that drop the fundamental still carry the pitch
      for (const [shift, level] of [[0, 1], [12, 0.5]] as const) {
        const osc = v.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = freqOf(midi + shift);
        const layer = v.ctx.createGain();
        layer.gain.value = level;
        osc.connect(layer).connect(lp);
        osc.start(t);
        osc.stop(t + 1.25);
      }
    },
    [ensure],
  );

  /** A quiet held root under everything (null = off). */
  const setDrone = useCallback(
    (midi: number | null) => {
      const v = midi === null ? voice.current : ensure();
      if (!v) return;
      if (v.drone) {
        const { osc, gain } = v.drone;
        gain.gain.setTargetAtTime(0, v.ctx.currentTime, 0.05);
        osc.stop(v.ctx.currentTime + 0.3);
        v.drone = null;
      }
      setDroning(midi !== null);
      if (midi === null) return;
      const osc = v.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = freqOf(midi);
      const lp = v.ctx.createBiquadFilter();
      lp.frequency.value = 500;
      const gain = v.ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(0.08, v.ctx.currentTime, 0.1);
      osc.connect(lp).connect(gain).connect(v.master);
      osc.start();
      v.drone = { osc, gain };
    },
    [ensure],
  );

  // Hidden tab or leaving the page: silence, and let the audio hardware go.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) {
        stop();
        setDrone(null);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      stop();
      void voice.current?.ctx.close();
      voice.current = null;
    };
  }, [stop, setDrone]);

  return { playing, step, start, stop, update, queue: queueNext, playNote, setDrone, droning };
}
