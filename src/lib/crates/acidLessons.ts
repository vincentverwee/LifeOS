// Static: the Learn lessons for the 303 studio — a short explanation, a preset to
// load into the editor and a small task. A lesson is "done" once a pattern saved
// from it exists (AcidPattern.fromLesson).
import { STEPS, defaultPattern, type Pattern, type Step, REST, NOTE_NAMES } from "./acid";

/**
 * A line in shorthand, one token per step: "-" rest, "~" tie, a note name ("A",
 * "C#") with ' for an octave up or , for down, then ! for accent and / for slide.
 * E.g. "A A! - C'/ D ~".
 */
export function line(text: string): Step[] {
  const steps = text
    .trim()
    .split(/\s+/)
    .map((t): Step => {
      if (t === "-") return { ...REST };
      if (t === "~") return { ...REST, gate: "tie" };
      const m = /^([A-G]#?)([',]?)(!?)(\/?)$/.exec(t);
      const note = m ? NOTE_NAMES.indexOf(m[1]) : -1;
      if (!m || note < 0) throw new Error(`Bad step "${t}"`);
      return { note, octave: m[2] === "'" ? 1 : m[2] === "," ? -1 : 0, accent: m[3] === "!", slide: m[4] === "/", gate: "note" };
    });
  return [...steps, ...Array.from({ length: STEPS - steps.length }, () => ({ ...REST }))];
}

export type AcidLesson = { id: string; title: string; text: string; task: string; preset: Pattern };

const p = (steps: string, o: Partial<Pattern> = {}): Pattern => ({ ...defaultPattern(), steps: line(steps), ...o });

export const ACID_LESSONS: AcidLesson[] = [
  {
    id: "root",
    title: "Root note groove",
    text: "Most acid lines live on one note: the root. Sixteen steps of A is already a groove. The filter and the rhythm do the talking.",
    task: "Play it, then change two steps to the C above the root. Hear how it pulls away and comes back.",
    preset: p("A A A A A A A A A A A A A A A A", { accent: 0, envMod: 40 }),
  },
  {
    id: "rests",
    title: "Rests make the rhythm",
    text: "Silence is a note too. Taking steps out turns a stream of 16ths into a riff. Off-beat gaps make it bounce.",
    task: "Add rests until the line has a rhythm you could clap. Try keeping step 1 and step 9 as notes.",
    preset: p("A - A A - A - A A - A A - A - A"),
  },
  {
    id: "accent",
    title: "Accent",
    text: "An accent makes a step louder and kicks the filter harder: the \"bite\". A few accents in the right spots make it pump; accents everywhere make nothing stand out.",
    task: "Turn the Accent knob up, then move the accents around. Find the spot that makes it pump with a kick on every beat.",
    preset: p("A! A - A A! - A A A! A - A A! - A A", { accent: 80 }),
  },
  {
    id: "slide",
    title: "Slide",
    text: "A slide glides the pitch into the next step and doesn't retrigger the envelope, so the two notes melt together. That's the 303's rubbery squelch.",
    task: "Put a slide on a step before a jump up (like A → C'). Then try sliding down instead.",
    preset: p("A A/ C' A - A/ G A A A/ C' - A G/ A -"),
  },
  {
    id: "octaves",
    title: "Octave jumps",
    text: "The same note an octave up keeps the line in key but gives it energy. Acid often bounces between the root and its octave.",
    task: "Make every fourth step an octave up. Then add a slide into one of them.",
    preset: p("A A A' A A A A' A A A A' A A A/ A' A"),
  },
  {
    id: "squelch",
    title: "Cutoff + resonance",
    text: "Cutoff is how much of the bright sound gets through; resonance makes the filter sing at that point. Low cutoff with high resonance is the classic acid squelch.",
    task: "While it plays, sweep Cutoff slowly from low to high. Then do it again with Resonance at the top.",
    preset: p("A - A A C' A - A A - G A A A/ C' A", { cutoff: 15, resonance: 85 }),
  },
  {
    id: "envelope",
    title: "Env mod + decay",
    text: "Env mod is how far the filter jumps open on each note; decay is how fast it closes again. Short decay = plucky, long decay = wah.",
    task: "Set Env mod high, then switch Decay between the left and right ends. Which one sounds like a pluck?",
    preset: p("A A - A A! - A A - A A A! - A A -", { envMod: 85, decay: 15 }),
  },
  {
    id: "scales",
    title: "Scales",
    text: "Minor is the safe acid scale. Phrygian adds the dark half-step above the root (A → A#). Dorian is minor with a brighter 6th (F#).",
    task: "Keep the line, switch the scale between minor, phrygian and dorian, and listen to the mood change.",
    preset: p("A A# A - C' A A# - A G A - A# A/ C' A", { scale: "phrygian" }),
  },
];

export const ACID_LESSONS_BY_ID = new Map(ACID_LESSONS.map((l) => [l.id, l]));
