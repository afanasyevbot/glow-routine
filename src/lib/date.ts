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
