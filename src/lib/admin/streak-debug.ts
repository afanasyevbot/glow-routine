import type { StreakItem, StreakCheckIn } from "@/lib/streak";
import { isEveryOtherDayActiveForDate, isWeeklyActiveForDate } from "@/lib/date";

const ACTIVE_DAY_THRESHOLD = 0.25;

export interface StreakDebugRow {
  date: string;
  expected: number;
  completed: number;
  pct: number;
  result: "active" | "rest" | "broken";
  missingItemIds: string[];
}

function isExpectedOn(item: StreakItem, dateStr: string): boolean {
  const createdKey = item.created_at.slice(0, 10);
  if (createdKey > dateStr) return false;
  if (item.deleted_at && item.deleted_at.slice(0, 10) < dateStr) return false;
  if (item.frequency !== "every_other_day" && item.frequency !== "weekly") return true;
  const d = new Date(dateStr + "T12:00:00");
  return item.frequency === "weekly" ? isWeeklyActiveForDate(d) : isEveryOtherDayActiveForDate(d);
}

function prevDay(s: string): string {
  const d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function buildStreakDebugRows(
  items: StreakItem[],
  checkIns: StreakCheckIn[],
  today: string,
  days: number,
): StreakDebugRow[] {
  const byDate = new Map<string, Set<string>>();
  for (const c of checkIns) {
    if (!c.completed) continue;
    if (!byDate.has(c.date)) byDate.set(c.date, new Set());
    byDate.get(c.date)!.add(c.routine_item_id);
  }
  const rows: StreakDebugRow[] = [];
  let cursor = today;
  for (let i = 0; i < days; i++) {
    const expected = items.filter((it) => isExpectedOn(it, cursor));
    const done = byDate.get(cursor) ?? new Set<string>();
    const completed = expected.filter((it) => done.has(it.id)).length;
    const total = expected.length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    let result: "active" | "rest" | "broken";
    if (total === 0) result = "rest";
    else if (completed === 0) result = "broken";
    else result = completed / total >= ACTIVE_DAY_THRESHOLD ? "active" : "broken";
    rows.push({
      date: cursor,
      expected: total,
      completed,
      pct,
      result,
      missingItemIds: expected.filter((it) => !done.has(it.id)).map((it) => it.id),
    });
    cursor = prevDay(cursor);
  }
  return rows;
}
