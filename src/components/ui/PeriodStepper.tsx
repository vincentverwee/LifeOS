"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Sheep } from "@/components/icons/Sheep";
import { Sheet } from "@/components/recipes/Sheet";

export type PeriodOption = { value: string; label: string; hint?: string };

/**
 * The one period picker: ‹ [December ▾] ›. Arrows step to the neighbouring period,
 * the name opens every period in a sheet. `options` newest first; links keep `?param=`.
 */
export function PeriodStepper({
  options,
  value,
  param = "period",
  noun = "period",
  compact = false,
}: {
  options: PeriodOption[];
  value: string;
  param?: string;
  noun?: string;
  /** Phones show only the name button; the arrows come back from `sm`. */
  compact?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const i = options.findIndex((o) => o.value === value);
  const href = (v: string) => `${pathname}?${param}=${encodeURIComponent(v)}`;
  const older = options[i + 1];
  const newer = i > 0 ? options[i - 1] : undefined;
  const hide = compact ? "hidden sm:flex" : "flex";
  const arrow = `btn btn-ghost ${hide} h-11 w-11 shrink-0 text-lg`;
  const spacer = `${compact ? "hidden sm:block" : ""} h-11 w-11 shrink-0`;

  return (
    <nav aria-label={`Choose ${noun}`} className="flex min-w-0 items-center">
      {older ? (
        <Link href={href(older.value)} aria-label={`Previous ${noun}: ${older.label}`} className={arrow}>
          ‹
        </Link>
      ) : (
        <span className={spacer} />
      )}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn flex min-h-11 min-w-0 max-w-[40vw] items-center gap-1 rounded-full border border-border bg-surface px-3 text-sm font-medium text-foreground sm:max-w-none"
      >
        <span className="truncate">{options[i]?.label ?? "Choose"}</span>
        <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-ink-muted" />
      </button>
      {newer ? (
        <Link href={href(newer.value)} aria-label={`Next ${noun}: ${newer.label}`} className={arrow}>
          ›
        </Link>
      ) : (
        <span className={spacer} />
      )}

      <Sheet open={open} onOpenChange={setOpen} title={`Pick a ${noun}`}>
        <ul className="card-list">
          {options.map((o) => {
            const active = o.value === value;
            return (
              <li key={o.value}>
                <Link
                  href={href(o.value)}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  // The active row scrolls into view when the sheet opens, even in a long list.
                  ref={active ? (el) => el?.scrollIntoView({ block: "center" }) : undefined}
                  className={`tap flex min-h-12 items-center gap-3 px-4 py-2 ${active ? "bg-surface-muted font-semibold" : ""}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-foreground">{o.label}</span>
                    {o.hint && <span className="block truncate text-xs text-ink-muted">{o.hint}</span>}
                  </span>
                  {active && <Sheep size={24} decorative className="shrink-0 text-primary" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </nav>
  );
}
