import type { SupabaseClient } from "@supabase/supabase-js";

export interface CheckIn {
  id: string;
  user_id: string;
  routine_item_id: string;
  date: string;
  completed: boolean;
  completed_at: string | null;
}

/**
 * Fetch ALL check-ins for a user on/after `sinceKey`, paginating past
 * PostgREST's per-request row cap (1000 by default).
 *
 * Why this exists: a single `.select()` silently returns at most 1000 rows.
 * An active user accumulates ~25 check-ins/day, so a 90-day window exceeds
 * 1000 rows in ~6 weeks — after which the unpaginated query dropped the most
 * recent days and the streak collapsed to 0. Range pagination always works
 * because each page stays within the server cap.
 *
 * `columns` is narrowed by callers (streak calc only needs 3 fields).
 */
export async function getCheckInsSince(
  supabase: SupabaseClient,
  userId: string,
  sinceKey: string,
  columns = "*"
): Promise<CheckIn[]> {
  const PAGE = 1000;
  const all: CheckIn[] = [];
  let from = 0;

  // Stable ordering (date, then id) is required for correct range pagination —
  // without it, rows can shift between pages and get skipped or duplicated.
  for (;;) {
    const { data, error } = await supabase
      .from("check_ins")
      .select(columns)
      .eq("user_id", userId)
      .gte("date", sinceKey)
      .order("date", { ascending: false })
      .order("routine_item_id", { ascending: true })
      .range(from, from + PAGE - 1);

    if (error) throw error;
    const rows = (data ?? []) as unknown as CheckIn[];
    all.push(...rows);
    if (rows.length < PAGE) break;
    from += PAGE;
  }

  return all;
}

/**
 * Fetch EVERY check-in for a user, regardless of date. Used by the data
 * export (GDPR portability) where truncating to 1000 rows would silently drop
 * a user's recent history. Delegates to the paginated `getCheckInsSince` with
 * an early sentinel date so all rows are returned.
 */
export function getAllCheckIns(
  supabase: SupabaseClient,
  userId: string,
  columns = "*"
): Promise<CheckIn[]> {
  return getCheckInsSince(supabase, userId, "1970-01-01", columns);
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
