"use client";

import { useOptimistic } from "react";
import { useQuickAction } from "@/components/ui/useQuickAction";
import { SheepCheckbox } from "@/components/reminders/SheepCheckbox";
import { setSeasonSeen } from "@/lib/actions/breeds";

/** "Seen it this month": ticks the current month's calendar sight, like a Last done sheep box. */
export function SeasonSeen({ seen, what }: { seen: boolean; what: string }) {
  const [shown, setShown] = useOptimistic(seen);
  const { pending, run, error } = useQuickAction();
  return (
    <label className="flex items-center gap-3">
      <SheepCheckbox
        checked={shown}
        label={`seen ${what} this month`}
        disabled={pending}
        onChange={() =>
          run(async () => {
            setShown(!shown);
            return setSeasonSeen(!shown);
          })
        }
      />
      <span className="text-foreground">
        {shown ? "Seen it this month" : "Seen it? Tick it off"}
        {error && <span role="alert" className="block text-sm text-critical">{error}</span>}
      </span>
    </label>
  );
}
