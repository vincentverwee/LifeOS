"use client";

import { PeriodStepper } from "@/components/ui/PeriodStepper";

type StudyPeriodSelectProps = {
  periods: { id: string; name: string }[];
  activeId: string;
};

/** ‹ period › stepper that reloads the current page with `?period=`. */
export function StudyPeriodSelect({ periods, activeId }: StudyPeriodSelectProps) {
  if (periods.length < 2) return null;
  return <PeriodStepper options={periods.map((p) => ({ value: p.id, label: p.name }))} value={activeId} noun="study period" compact />;
}
