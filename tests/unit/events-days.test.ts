import { describe, expect, it } from "vitest";
import { LOCAL_MAX_DAYS, localDays, localPerDay } from "@/lib/events-search";

const now = new Date("2026-12-24T18:00:00Z"); // 10 AM in San Francisco

describe("which days the local calendars are asked for", () => {
  it("is just the day of a stretch of free time, even well over a week ahead", () => {
    // Saturday 2 January 2027, 11 AM – 3 PM in San Francisco
    expect(localDays("2027-01-02T19:00:00Z", "2027-01-02T23:00:00Z", now)).toEqual(["2027-01-02"]);
  });

  it("covers both days of free time that runs past midnight", () => {
    // 10 PM Jan 2 – 2 AM Jan 3 in San Francisco
    expect(localDays("2027-01-03T06:00:00Z", "2027-01-03T10:00:00Z", now)).toEqual(["2027-01-02", "2027-01-03"]);
  });

  it("covers the next two weeks of a general search, starting today", () => {
    const days = localDays(now.toISOString(), new Date(now.getTime() + 14 * 24 * 3600_000).toISOString(), now);
    expect(days[0]).toBe("2026-12-24");
    expect(days).toContain("2027-01-02");
    expect(days).toHaveLength(LOCAL_MAX_DAYS);
  });

  it("never asks for more than two weeks, or for days already gone", () => {
    expect(localDays(now.toISOString(), new Date(now.getTime() + 30 * 24 * 3600_000).toISOString(), now)).toHaveLength(LOCAL_MAX_DAYS);
    expect(localDays("2026-12-01T00:00:00Z", "2026-12-25T00:00:00Z", now)[0]).toBe("2026-12-24");
    expect(localDays("2026-12-01T00:00:00Z", "2026-12-02T00:00:00Z", now)).toEqual([]);
  });

  it("keeps every event of a short search, the top few a day of a long one", () => {
    expect(localPerDay(1)).toBeGreaterThan(30);
    expect(localPerDay(14)).toBe(10);
  });
});
