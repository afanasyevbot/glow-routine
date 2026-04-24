import { dateKey, isEveryOtherDayActiveForDate } from "@/lib/date";

export interface StreakItem {
  id: string;
  frequency: string | null;
  created_at: string;
  deleted_at: string | null;
}

export interface StreakCheckIn {
  routine_item_id: string;
  date: string;
  completed: boolean;
}

/**
 * Is `item` part of the expected set for date `dateStr`?
 *
 * Lifecycle:
 *  - The item must have existed on or before that date.
 *  - It must not have been deleted before that date. Items deleted ON the
 *    date itself are still counted — deleting mid-day after completing
 *    shouldn't retroactively erase the completion.
 *
 * Frequency:
 *  - daily → always expected.
 *  - every_other_day → expected only on "on" days (global parity for now).
 */
function isExpectedOn(item: StreakItem, dateStr: string): boolean {
  const createdKey = item.created_at.slice(0, 10);
  if (createdKey > dateStr) return false;
  if (item.deleted_at) {
    const deletedKey = item.deleted_at.slice(0, 10);
    if (deletedKey < dateStr) return false;
  }
  if (item.frequency !== "every_other_day") return true;
  const d = new Date(dateStr + "T12:00:00");
  return isEveryOtherDayActiveForDate(d);
}

function prevDay(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  d.setDate(d.getDate() - 1);
  return dateKey(d);
}

/**
 * Evaluate a single day. Returns:
 *   - "perfect"  → every expected item was completed (count toward streak)
 *   - "rest"     → nothing expected that day (skip, don't break)
 *   - "broken"   → something expected wasn't completed (end streak)
 */
function evaluateDay(
  items: StreakItem[],
  completedByDate: Map<string, Set<string>>,
  dateStr: string,
): "perfect" | "rest" | "broken" {
  const expected = items.filter((i) => isExpectedOn(i, dateStr));
  if (expected.length === 0) return "rest";
  const completedSet = completedByDate.get(dateStr) ?? new Set<string>();
  for (const item of expected) {
    if (!completedSet.has(item.id)) return "broken";
  }
  return "perfect";
}

/**
 * Pure streak calculation from raw check-ins and routine items.
 *
 * Rules:
 *  - "Perfect day" = every routine item expected on that date was completed.
 *  - Rest days (nothing expected) are skipped — they neither count nor break.
 *  - Today is tolerated if in-progress: we start from yesterday if today
 *    is not yet perfect, so the streak doesn't show 0 mid-routine.
 *  - Walks backward until it hits a broken day or runs out of lookback.
 *
 * @param today  Injected YYYY-MM-DD — never call todayKey() inside so tests
 *               can pin time without mocking.
 * @param maxDays  Safety cap on how far back to walk.
 */
export function calculateStreakFromRaw(
  items: StreakItem[],
  checkIns: StreakCheckIn[],
  today: string,
  maxDays = 365,
): number {
  const completedByDate = new Map<string, Set<string>>();
  for (const ci of checkIns) {
    if (!ci.completed) continue;
    if (!completedByDate.has(ci.date)) completedByDate.set(ci.date, new Set());
    completedByDate.get(ci.date)!.add(ci.routine_item_id);
  }

  let streak = 0;
  let cursor = today;
  const todayResult = evaluateDay(items, completedByDate, today);

  if (todayResult === "broken") {
    // Today is in-progress — start counting from yesterday so a streak of
    // perfect prior days stays visible while the user works through today.
    cursor = prevDay(today);
  }

  for (let i = 0; i < maxDays; i++) {
    const result = evaluateDay(items, completedByDate, cursor);
    if (result === "perfect") {
      streak++;
    } else if (result === "broken") {
      break;
    }
    // "rest" → skip silently
    cursor = prevDay(cursor);
  }

  return streak;
}
