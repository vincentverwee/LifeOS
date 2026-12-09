"use client";

import { useState } from "react";
import type { Knob, Pattern, Wave } from "@/lib/crates/acid";

export const KNOB_HELP: Record<Knob, { label: string; help: string }> = {
  cutoff: { label: "Cutoff", help: "How much brightness gets through the filter. Low = dark and muffled, high = open and buzzy." },
  resonance: { label: "Reso", help: "Makes the filter sing at the cutoff. High resonance + low cutoff = the acid squelch." },
  envMod: { label: "Env mod", help: "How far the filter jumps open on each note. More = more 'wow' per note." },
  decay: { label: "Decay", help: "How fast the filter closes after each note. Short = plucky, long = wah." },
  accent: { label: "Accent", help: "How hard accented steps hit: louder and a sharper filter kick." },
  swing: { label: "Swing", help: "Pushes every second 16th late, for a shuffled groove." },
};

/** The sound knobs as a compact row of sliders; tap a name for what it does. */
export function Knobs({
  pattern,
  onChange,
  knobs = ["cutoff", "resonance", "envMod", "decay", "accent", "swing"],
  wave = true,
}: {
  pattern: Pattern;
  onChange: (patch: Partial<Pattern>) => void;
  knobs?: Knob[];
  wave?: boolean;
}) {
  const [help, setHelp] = useState<Knob | null>(null);
  return (
    <div className="flex flex-col gap-1" data-no-rail>
      <div className="flex flex-wrap items-end gap-x-3 gap-y-1 landscape:flex-nowrap">
        {knobs.map((k) => (
          <label key={k} className="flex min-w-0 basis-[calc((100%-1.5rem)/3)] flex-col landscape:flex-1 landscape:basis-auto">
            <button type="button" aria-expanded={help === k} onClick={() => setHelp(help === k ? null : k)} className="min-h-11 truncate text-left text-xs whitespace-nowrap text-ink-muted">
              {KNOB_HELP[k].label} <span aria-hidden="true">ⓘ</span>
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={pattern[k]}
              onChange={(e) => onChange({ [k]: Number(e.target.value) })}
              aria-label={KNOB_HELP[k].label}
              className="h-11 w-full accent-primary"
            />
          </label>
        ))}
        {wave && (
          <div className="flex shrink-0 rounded-full border border-border p-0.5 text-xs portrait:ml-auto" role="radiogroup" aria-label="Wave">
            {(["saw", "square"] as Wave[]).map((w) => (
              <button
                key={w}
                type="button"
                role="radio"
                aria-checked={pattern.wave === w}
                onClick={() => onChange({ wave: w })}
                className={`min-h-11 rounded-full px-3 ${pattern.wave === w ? "bg-primary text-primary-foreground" : "text-ink-muted"}`}
              >
                {w === "saw" ? "Saw" : "Sq"}
              </button>
            ))}
          </div>
        )}
      </div>
      {help && <p className="text-[12px] text-ink-muted">{KNOB_HELP[help].help}</p>}
    </div>
  );
}
