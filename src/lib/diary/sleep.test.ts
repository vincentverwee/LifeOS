import { describe, expect, it } from "vitest";
import { angleToMinutes, formatClock, isClockMinutes, minutesToAngle, pointAngle, sleepMinutes, wrapMinutes } from "./sleep";

describe("sleep dial", () => {
  it("counts sleep across midnight", () => {
    expect(sleepMinutes(23 * 60 + 30, 7 * 60 + 15)).toBe(465);
    expect(sleepMinutes(60, 480)).toBe(420);
    expect(sleepMinutes(480, 480)).toBe(0);
  });

  it("maps angles and minutes both ways, snapped to 5", () => {
    expect(minutesToAngle(720)).toBe(180);
    expect(angleToMinutes(180)).toBe(720);
    expect(angleToMinutes(359.9)).toBe(0);
    expect(angleToMinutes(-90)).toBe(1080);
    expect(angleToMinutes(1.1)).toBe(5);
  });

  it("reads a point's angle clockwise from the top", () => {
    expect(pointAngle(0, -1)).toBe(0);
    expect(pointAngle(1, 0)).toBe(90);
    expect(pointAngle(0, 1)).toBe(180);
    expect(pointAngle(-1, 0)).toBe(270);
  });

  it("wraps and validates times", () => {
    expect(wrapMinutes(1440 + 32)).toBe(30);
    expect(wrapMinutes(-10)).toBe(1430);
    expect([0, 5, 1435].every(isClockMinutes)).toBe(true);
    expect([-5, 3, 1440, 7.5, NaN].some(isClockMinutes)).toBe(false);
    expect(formatClock(450)).toBe("07:30");
    expect(formatClock(1410)).toBe("23:30");
  });
});
