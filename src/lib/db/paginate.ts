import type { SupabaseClient } from "@supabase/supabase-js";

const PAGE = 1000;

/**
 * Fetch EVERY row belonging to a user from `table`, paginating past
 * PostgREST's per-request row cap (1000 by default).
 *
 * Why this exists: a single `.select()` silently returns at most 1000 rows, so
 * any unpaginated full-table read truncates the result for active users. The
 * data export needs complete data (GDPR portability), so it must paginate.
 *
 * Ordering by the primary key `id` keeps pagination stable: `id` is unique, so
 * rows can't shift between page boundaries and get skipped or duplicated the
 * way they could when ordering by a non-unique column like `date`.
 */
export async function fetchAllForUser<T>(
  supabase: SupabaseClient,
  table: string,
  userId: string,
  columns = "*"
): Promise<T[]> {
  const all: T[] = [];
  let from = 0;

  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq("user_id", userId)
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);

    if (error) throw error;
    const rows = (data ?? []) as unknown as T[];
    all.push(...rows);
    if (rows.length < PAGE) break;
    from += PAGE;
  }

  return all;
}
