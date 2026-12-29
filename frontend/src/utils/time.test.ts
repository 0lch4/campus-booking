import { describe, expect, it } from "vitest";
import { dayRange, formatTime, localDateTime, todayDate } from "./time.ts";

describe("time utils", () => {
  it("todayDate is YYYY-MM-DD", () => {
    expect(todayDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("dayRange covers one local day", () => {
    const { from, to } = dayRange("2026-03-10");
    expect(new Date(from)).toEqual(new Date("2026-03-10T00:00"));
    expect(new Date(to)).toEqual(new Date("2026-03-11T00:00"));
  });

  it("localDateTime is invalid when a part is empty", () => {
    expect(Number.isNaN(localDateTime("", "09:00").getTime())).toBe(true);
    expect(Number.isNaN(localDateTime("2026-03-10", "").getTime())).toBe(true);
    expect(localDateTime("2026-03-10", "09:30")).toEqual(
      new Date("2026-03-10T09:30"),
    );
  });

  it("formatTime is 24h HH:MM", () => {
    expect(formatTime(new Date("2026-03-10T17:05").toISOString())).toBe(
      "17:05",
    );
  });
});
