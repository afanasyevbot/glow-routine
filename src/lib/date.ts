/**
 * Shared date utilities — always use LOCAL time so "today"
 * matches the user's actual day (not UTC, which can be a day ahead).
 */

/** Returns today's date as YYYY-MM-DD in LOCAL timezone. */
export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Formats a Date as YYYY-MM-DD in LOCAL timezone. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Returns true if the given date is an "on" day for every-other-day items.
 * Uses day-of-year so even days = on, odd days = rest.
 */
export function isEveryOtherDayActiveForDate(d: Date = new Date()): boolean {
  const start = new Date(d.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((d.getTime() - start.getTime()) / 86400000);
  return dayOfYear % 2 === 0;
}

export function isEveryOtherDayActive(): boolean {
  return isEveryOtherDayActiveForDate(new Date());
}

/**
 * Returns true if the given date is an "on" day for once-a-week items.
 * Uses day-of-year so exactly 1 in every 7 days is on (global, like every-other-day).
 */
export function isWeeklyActiveForDate(d: Date = new Date()): boolean {
  const start = new Date(d.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((d.getTime() - start.getTime()) / 86400000);
  return dayOfYear % 7 === 0;
}

export function isWeeklyActive(): boolean {
  return isWeeklyActiveForDate(new Date());
}

/**
 * Returns true if a routine item is expected to be completed on the given date.
 * Daily items are always expected; every_other_day and weekly items only on active days.
 */
export function isItemExpectedOnDate(
  frequency: string | null | undefined,
  dateStr?: string
): boolean {
  if (frequency !== "every_other_day" && frequency !== "weekly") return true;
  const d = dateStr ? new Date(dateStr + "T12:00:00") : new Date();
  return frequency === "weekly" ? isWeeklyActiveForDate(d) : isEveryOtherDayActiveForDate(d);
}

export function isItemExpectedToday(frequency: string | null | undefined): boolean {
  return isItemExpectedOnDate(frequency);
}

export function formatDateFull(dateStr: string): string {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric",
  });
}

export function formatDateShort(dateStr: string): string {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", {
    month: "short", day: "numeric",
  });
}

export function formatDateMedium(dateStr: string): string {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "short", month: "long", day: "numeric",
  });
}
