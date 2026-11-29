"use client";

import { useOptimistic, useTransition } from "react";
import { SheepCheckbox } from "@/components/reminders/SheepCheckbox";
import { setSeasonSeen } from "@/lib/actions/breeds";

/** "Seen it this month": ticks the current month's calendar sight, like a Last done sheep box. */
export function SeasonSeen({ seen, what }: { seen: boolean; what: string }) {
  const [shown, setShown] = useOptimistic(seen);
  const [pending, startTransition] = useTransition();
  return (
    <label className="flex items-center gap-3">
      <SheepCheckbox
        checked={shown}
        label={`seen ${what} this month`}
        disabled={pending}
        onChange={() =>
          startTransition(async () => {
            setShown(!shown);
            await setSeasonSeen(!shown);
          })
        }
      />
      <span className="text-foreground">{shown ? "Seen it this month" : "Seen it? Tick it off"}</span>
    </label>
  );
}
