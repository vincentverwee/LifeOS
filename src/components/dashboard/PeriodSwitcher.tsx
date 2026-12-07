import Link from "next/link";
import type { Period } from "@/lib/data/periods";
import { encodePeriodKey } from "@/lib/period";
import { formatDate } from "@/lib/format";
import { PeriodStepper } from "@/components/ui/PeriodStepper";

type PeriodSwitcherProps = {
  periods: Period[];
  activeKey: string;
};

export function PeriodSwitcher({ periods, activeKey }: PeriodSwitcherProps) {
  return (
    // Phones: a compact stepper that shares the title row. Larger screens: labelled.
    <div className="flex min-w-0 flex-col gap-1 text-sm">
      <span className="sr-only items-center justify-between text-ink-muted sm:not-sr-only sm:flex">
        Active period
        <Link href="/budget/settings" className="btn btn-ghost -mx-3 inline-flex min-h-11 px-3">
          + New
        </Link>
      </span>
      <PeriodStepper
        value={activeKey}
        options={periods.map((p) => ({
          value: encodePeriodKey(p),
          label: p.type === "cycle" ? p.name : `Trip · ${p.name}`,
          hint: p.type === "cycle" ? undefined : `${formatDate(p.startDate)}–${formatDate(p.endDate)}`,
        }))}
      />
    </div>
  );
}
