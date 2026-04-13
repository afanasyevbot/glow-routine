import type { SupabaseClient } from "@supabase/supabase-js";
import { todayKey } from "@/lib/date";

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

/**
 * Calculate streak from summaries (most recent first).
 * Summaries must be sorted by date DESC.
 * Checks for date gaps — a missing day breaks the streak.
 *
 * If today's entry exists but is not yet a perfect day (routine in progress),
 * it is skipped so the previous streak is preserved while the user works
 * through today's routine.
 */
export function calculateStreak(summaries: { date: string; is_perfect_day: boolean }[]): number {
  if (summaries.length === 0) return 0;

  // Skip today's entry if it's still in progress (not yet a perfect day).
  // This prevents an incomplete day from zeroing out the user's existing streak.
  const today = todayKey();
  let startIndex = 0;
  if (summaries[0].date === today && !summaries[0].is_perfect_day) {
    startIndex = 1;
  }

  let streak = 0;
  let expectedDate: string | null = null;

  for (let i = startIndex; i < summaries.length; i++) {
    const s = summaries[i];
    // Check for date gap
    if (expectedDate !== null && s.date !== expectedDate) break;
    if (!s.is_perfect_day) break;

    streak++;

    // Calculate the previous day
    const d = new Date(s.date + "T12:00:00Z");
    d.setDate(d.getDate() - 1);
    expectedDate = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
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
