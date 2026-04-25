import { describe, it, expect } from "vitest";
import { buildStreakDebugRows } from "@/lib/admin/streak-debug";
import type { StreakItem, StreakCheckIn } from "@/lib/streak";

describe("buildStreakDebugRows", () => {
  it("emits one row per day with expected/completed/result/missing", () => {
    const items: StreakItem[] = [
      { id: "a", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: null },
      { id: "b", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: null },
      { id: "c", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: null },
      { id: "d", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: null },
    ];
    const checkIns: StreakCheckIn[] = [
      { routine_item_id: "a", date: "2026-04-24", completed: true },
    ];
    const rows = buildStreakDebugRows(items, checkIns, "2026-04-25", 3);
    expect(rows.map((r) => ({ date: r.date, expected: r.expected, completed: r.completed, result: r.result }))).toEqual([
      { date: "2026-04-25", expected: 4, completed: 0, result: "broken" },
      { date: "2026-04-24", expected: 4, completed: 1, result: "active" }, // 25%
      { date: "2026-04-23", expected: 4, completed: 0, result: "broken" },
    ]);
    // Missing items on 2026-04-24 should be b, c, d (sorted irrelevant)
    expect(new Set(rows[1].missingItemIds)).toEqual(new Set(["b", "c", "d"]));
  });

  it("returns rest for a day with no expected items", () => {
    const items: StreakItem[] = [
      { id: "future", frequency: "daily", created_at: "2026-04-30T00:00:00Z", deleted_at: null },
    ];
    const rows = buildStreakDebugRows(items, [], "2026-04-25", 1);
    expect(rows[0].result).toBe("rest");
    expect(rows[0].expected).toBe(0);
  });

  it("excludes items deleted strictly before the date", () => {
    const items: StreakItem[] = [
      { id: "deleted", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: "2026-04-23T10:00:00Z" },
    ];
    const rows = buildStreakDebugRows(items, [], "2026-04-25", 3);
    expect(rows[0].expected).toBe(0); // 4-25: deleted before
    expect(rows[1].expected).toBe(0); // 4-24: deleted before
    expect(rows[2].expected).toBe(1); // 4-23: deleted same day, still expected
  });
});
