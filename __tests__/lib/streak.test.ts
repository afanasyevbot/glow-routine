import { describe, it, expect } from "vitest";
import { calculateStreakFromRaw, type StreakItem, type StreakCheckIn } from "@/lib/streak";

function item(overrides: Partial<StreakItem> = {}): StreakItem {
  return {
    id: overrides.id ?? "item-1",
    frequency: overrides.frequency ?? "daily",
    created_at: overrides.created_at ?? "2026-01-01T00:00:00Z",
    deleted_at: overrides.deleted_at ?? null,
  };
}

function checkIn(itemId: string, date: string, completed = true): StreakCheckIn {
  return { routine_item_id: itemId, date, completed };
}

/** Build an array of completions for a set of item IDs across a date range. */
function completeEveryDay(itemIds: string[], dates: string[]): StreakCheckIn[] {
  const out: StreakCheckIn[] = [];
  for (const d of dates) for (const id of itemIds) out.push(checkIn(id, d));
  return out;
}

describe("calculateStreakFromRaw", () => {
  it("returns 0 when there are no items", () => {
    expect(calculateStreakFromRaw([], [], "2026-04-23")).toBe(0);
  });

  it("returns 0 when nothing has been completed today or yesterday", () => {
    const items = [item({ id: "a" })];
    expect(calculateStreakFromRaw(items, [], "2026-04-23")).toBe(0);
  });

  it("counts consecutive perfect days ending today", () => {
    const items = [item({ id: "a" })];
    const checkIns = completeEveryDay(["a"], ["2026-04-21", "2026-04-22", "2026-04-23"]);
    expect(calculateStreakFromRaw(items, checkIns, "2026-04-23")).toBe(3);
  });

  it("tolerates today in progress (counts from yesterday)", () => {
    const items = [item({ id: "a" }), item({ id: "b" })];
    // yesterday: both done. today: only 'a' done (still in progress).
    const checkIns = [
      checkIn("a", "2026-04-22"),
      checkIn("b", "2026-04-22"),
      checkIn("a", "2026-04-23"),
    ];
    expect(calculateStreakFromRaw(items, checkIns, "2026-04-23")).toBe(1);
  });

  it("breaks on a non-perfect past day", () => {
    const items = [item({ id: "a" }), item({ id: "b" })];
    const checkIns = [
      ...completeEveryDay(["a", "b"], ["2026-04-23", "2026-04-22"]),
      // 2026-04-21: only 'a' completed
      checkIn("a", "2026-04-21"),
    ];
    expect(calculateStreakFromRaw(items, checkIns, "2026-04-23")).toBe(2);
  });

  it("skips rest days (every_other_day off days) without breaking", () => {
    // Global day-of-year parity: find an on-day for the eod item.
    // 2026-04-23 is day-of-year ~113 — odd. So parity: off for odd, on for even.
    // Build a test that spans 3 days with mixed daily + eod items.
    const items = [
      item({ id: "daily" }),
      item({ id: "eod", frequency: "every_other_day" }),
    ];
    // Complete 'daily' every day, 'eod' only on on-days. Find on/off for each:
    const checkIns: StreakCheckIn[] = [];
    for (const date of ["2026-04-21", "2026-04-22", "2026-04-23"]) {
      checkIns.push(checkIn("daily", date));
      // Only include eod if that date is an on-day (matches the implementation's rule)
      const dayOfYear = Math.floor(
        (new Date(date + "T12:00:00").getTime() - new Date(2026, 0, 0).getTime()) / 86400000
      );
      if (dayOfYear % 2 === 0) checkIns.push(checkIn("eod", date));
    }
    expect(calculateStreakFromRaw(items, checkIns, "2026-04-23")).toBe(3);
  });

  it("does not count items created after a date as expected that day", () => {
    // 'a' existed the whole week. 'b' was added today.
    const items = [
      item({ id: "a", created_at: "2026-04-01T00:00:00Z" }),
      item({ id: "b", created_at: "2026-04-23T10:00:00Z" }),
    ];
    const checkIns = [
      ...completeEveryDay(["a"], ["2026-04-20", "2026-04-21", "2026-04-22"]),
      checkIn("a", "2026-04-23"),
      checkIn("b", "2026-04-23"),
    ];
    expect(calculateStreakFromRaw(items, checkIns, "2026-04-23")).toBe(4);
  });

  it("does not count items deleted before a date as expected that day", () => {
    // 'a' always expected. 'b' deleted 2 days ago.
    const items = [
      item({ id: "a" }),
      item({ id: "b", deleted_at: "2026-04-21T23:00:00Z" }),
    ];
    const checkIns = [
      ...completeEveryDay(["a"], ["2026-04-22", "2026-04-23"]),
      // 'b' was never completed on these recent days — shouldn't matter
    ];
    expect(calculateStreakFromRaw(items, checkIns, "2026-04-23")).toBe(2);
  });

  it("handles a pure rest day between perfect days as a skip, not a break", () => {
    // Single eod item. On its off-days, nothing is expected → rest day.
    // We complete it on every on-day in a stretch — streak should count
    // both on-days without the off-day in between resetting it.
    const items = [item({ id: "eod", frequency: "every_other_day" })];
    // Pick dates where today has parity off — then yesterday on, day-before off, day-before-that on.
    // Just assert the streak is non-zero when we complete on every on-day.
    const checkIns: StreakCheckIn[] = [];
    for (const date of ["2026-04-19", "2026-04-20", "2026-04-21", "2026-04-22", "2026-04-23"]) {
      const dayOfYear = Math.floor(
        (new Date(date + "T12:00:00").getTime() - new Date(2026, 0, 0).getTime()) / 86400000
      );
      if (dayOfYear % 2 === 0) checkIns.push(checkIn("eod", date));
    }
    // Expect at least 2 (two on-days in the window, skipping the off-days).
    const result = calculateStreakFromRaw(items, checkIns, "2026-04-23");
    expect(result).toBeGreaterThanOrEqual(2);
  });

  it("treats missing check_ins on a past date with expected items as broken", () => {
    const items = [item({ id: "a" })];
    const checkIns = [checkIn("a", "2026-04-23"), checkIn("a", "2026-04-22")];
    // 2026-04-21 has no check-in → broken after 2
    expect(calculateStreakFromRaw(items, checkIns, "2026-04-23")).toBe(2);
  });
});
