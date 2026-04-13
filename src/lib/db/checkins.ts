import type { SupabaseClient } from "@supabase/supabase-js";

export interface CheckIn {
  id: string;
  user_id: string;
  routine_item_id: string;
  date: string;
  completed: boolean;
  completed_at: string | null;
}

export async function getCheckInsForDate(
  supabase: SupabaseClient,
  userId: string,
  date: string
): Promise<CheckIn[]> {
  const { data, error } = await supabase
    .from("check_ins")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date);

  if (error) throw error;
  return data as CheckIn[];
}

/**
 * Toggle a check-in. Uses upsert with unique constraint on (routine_item_id, date).
 * Idempotent — safe to retry from offline queue.
 *
 * Auto-starts replenishment tracking: if the user is completing a product for
 * the first time ever (started_at is null), set started_at = today so the
 * countdown begins without any manual action.
 */
export async function toggleCheckIn(
  supabase: SupabaseClient,
  userId: string,
  routineItemId: string,
  date: string,
  completed: boolean
): Promise<CheckIn> {
  const { data, error } = await supabase
    .from("check_ins")
    .upsert(
      {
        user_id: userId,
        routine_item_id: routineItemId,
        date,
        completed,
        completed_at: completed ? new Date().toISOString() : null,
      },
      { onConflict: "routine_item_id,date" }
    )
    .select()
    .single();

  if (error) throw error;

  // Auto-start replenishment tracking on first ever check-in
  if (completed) {
    await supabase
      .from("routine_items")
      .update({ started_at: date })
      .eq("id", routineItemId)
      .is("started_at", null); // only set if not already tracking
  }

  return data as CheckIn;
}
