import type { SupabaseClient } from "@supabase/supabase-js";
import { todayKey, isItemExpectedOnDate, dateKey } from "@/lib/date";

export interface DailySummary {
  date: string;
  total_items: number;
  completed_items: number;
  completion_pct: number;
  is_perfect_day: boolean;
}

/**
 * Pure computation — no DB access.
 * Used by both client (optimistic UI) and upsert logic.
 */
export function computeDaySummary(totalItems: number, completedItems: number) {
  const completion_pct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  return {
    total_items: totalItems,
    completed_items: completedItems,
    completion_pct,
    is_perfect_day: totalItems > 0 && completion_pct === 100,
  };
}

/** Returns the YYYY-MM-DD string for the day before the given date string. */
function prevDay(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  d.setDate(d.getDate() - 1);
  return dateKey(d);
}

/**
 * Calculate streak from summaries (most recent first).
 * Summaries must be sorted by date DESC.
 *
 * Rules:
 * - A streak is only "alive" if the most recent perfect day is today or yesterday.
 *   Anything older means the streak was broken.
 * - If today's entry exists but is not yet perfect (routine in progress), skip it
 *   and require yesterday to be the next entry — preserving the streak while
 *   the user is still working through today's routine.
 * - Any gap between consecutive days immediately ends the count.
 */
export function calculateStreak(summaries: { date: string; is_perfect_day: boolean }[]): number {
  if (summaries.length === 0) return 0;

  const today = todayKey();
  const yesterday = prevDay(today);

  let startIndex = 0;
  // Seed expectedDate so the gap check fires on the very first loop iteration.
  let expectedDate: string;

  if (summaries[0].date === today) {
    if (summaries[0].is_perfect_day) {
      // Today is already done — count from today
      expectedDate = today;
      startIndex = 0;
    } else {
      // Today is in progress — skip it, next entry must be yesterday
      expectedDate = yesterday;
      startIndex = 1;
    }
  } else if (summaries[0].date === yesterday) {
    // No entry for today yet — OK to count from yesterday
    expectedDate = yesterday;
    startIndex = 0;
  } else {
    // Most recent summary is older than yesterday — streak is broken
    return 0;
  }

  let streak = 0;

  for (let i = startIndex; i < summaries.length; i++) {
    const s = summaries[i];
    // Gap or non-perfect day ends the streak
    if (s.date !== expectedDate) break;
    if (!s.is_perfect_day) break;

    streak++;
    expectedDate = prevDay(s.date);
  }

  return streak;
}

export async function upsertDailySummary(
  supabase: SupabaseClient,
  userId: string,
  date: string,
  summary: ReturnType<typeof computeDaySummary>
) {
  const { error } = await supabase
    .from("daily_summaries")
    .upsert(
      { user_id: userId, date, ...summary },
      { onConflict: "user_id,date" }
    );

  if (error) throw error;
}

/**
 * Recomputes daily_summaries for the last N days from check_ins data.
 * Heals summaries written with the old logic that counted rest-day
 * every_other_day items toward the total, preventing perfect-day marks.
 *
 * Uses current active routine_items as the expected set — an approximation,
 * but correct for the common case (items rarely change frequency).
 */
export async function healRecentSummaries(
  supabase: SupabaseClient,
  userId: string,
  lookbackDays = 60
): Promise<void> {
  const { data: items, error: itemsErr } = await supabase
    .from("routine_items")
    .select("id, frequency, is_active")
    .eq("user_id", userId)
    .eq("is_active", true);
  if (itemsErr || !items || items.length === 0) return;

  const since = new Date();
  since.setDate(since.getDate() - lookbackDays);
  const sinceKey = dateKey(since);

  const { data: checkIns, error: ciErr } = await supabase
    .from("check_ins")
    .select("routine_item_id, date, completed")
    .eq("user_id", userId)
    .gte("date", sinceKey);
  if (ciErr || !checkIns) return;

  // Group completed check-ins by date
  const byDate = new Map<string, Set<string>>();
  for (const ci of checkIns as { routine_item_id: string; date: string; completed: boolean }[]) {
    if (!ci.completed) continue;
    if (!byDate.has(ci.date)) byDate.set(ci.date, new Set());
    byDate.get(ci.date)!.add(ci.routine_item_id);
  }

  const today = todayKey();
  const rows: {
    user_id: string; date: string;
    total_items: number; completed_items: number;
    completion_pct: number; is_perfect_day: boolean;
  }[] = [];

  for (const [date, completedSet] of Array.from(byDate.entries())) {
    if (date > today) continue;
    const expected = (items as { id: string; frequency: string | null }[]).filter((i) =>
      isItemExpectedOnDate(i.frequency, date)
    );
    const completedCount = expected.filter((i) => completedSet.has(i.id)).length;
    const summary = computeDaySummary(expected.length, completedCount);
    rows.push({ user_id: userId, date, ...summary });
  }

  if (rows.length === 0) return;
  // Upsert all recomputed rows so days falsely flagged non-perfect due to the
  // every_other_day bug get corrected.
  await supabase
    .from("daily_summaries")
    .upsert(rows, { onConflict: "user_id,date" });
}

export async function getRecentSummaries(
  supabase: SupabaseClient,
  userId: string,
  limit = 30
): Promise<DailySummary[]> {
  const { data, error } = await supabase
    .from("daily_summaries")
    .select("date, total_items, completed_items, completion_pct, is_perfect_day")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data as DailySummary[];
}
