// Pure maths for the sleep dial: times are minutes after midnight, the dial is 24 h with 0:00 on top.

export const DAY_MINUTES = 1440;
export const STEP = 5;

/** A bedtime / wake time: a whole minute of the day on a 5-minute step. */
export function isClockMinutes(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < DAY_MINUTES && value % STEP === 0;
}

/** Wraps any minute count into 0–1435 on a 5-minute step. */
export function wrapMinutes(min: number): number {
  const snapped = Math.round(min / STEP) * STEP;
  return ((snapped % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
}

/** Degrees clockwise from the top. */
export function minutesToAngle(min: number): number {
  return (min / DAY_MINUTES) * 360;
}

/** Degrees clockwise from the top (any value) → minutes, snapped to 5. */
export function angleToMinutes(angle: number): number {
  return wrapMinutes((angle / 360) * DAY_MINUTES);
}

/** The angle of a point (dx, dy from the centre, y down), clockwise from the top. */
export function pointAngle(dx: number, dy: number): number {
  return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
}

/** Minutes asleep from bedtime to wake time, across midnight: 23:30 → 07:15 = 465. */
export function sleepMinutes(bed: number, wake: number): number {
  return (wake - bed + DAY_MINUTES) % DAY_MINUTES;
}

/** 450 → "07:30". */
export function formatClock(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}
