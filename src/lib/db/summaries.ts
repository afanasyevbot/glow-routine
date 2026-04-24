import type { SupabaseClient } from "@supabase/supabase-js";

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
