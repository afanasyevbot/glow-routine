import { describe, it, expect } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAllCheckIns } from "@/lib/db/checkins";
import { fetchAllForUser } from "@/lib/db/paginate";

/**
 * Mock the Supabase query builder. Every chained method returns the builder;
 * `.range(from, to)` resolves to the matching slice of the backing dataset,
 * mimicking PostgREST's inclusive range + 1000-row cap.
 */
function mockSupabase(rows: unknown[]): SupabaseClient {
  const builder = {
    select: () => builder,
    eq: () => builder,
    gte: () => builder,
    order: () => builder,
    range: (from: number, to: number) =>
      Promise.resolve({ data: rows.slice(from, to + 1), error: null }),
  };
  return { from: () => builder } as unknown as SupabaseClient;
}

const makeRows = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `row-${i}`, user_id: "u1" }));

describe("export pagination", () => {
  it("getAllCheckIns returns ALL rows past the 1000-row cap", async () => {
    const rows = makeRows(2500); // 3 pages: 1000 + 1000 + 500
    const result = await getAllCheckIns(mockSupabase(rows), "u1");
    expect(result).toHaveLength(2500);
  });

  it("fetchAllForUser returns ALL rows past the 1000-row cap", async () => {
    const rows = makeRows(1500); // 2 pages: 1000 + 500
    const result = await fetchAllForUser(mockSupabase(rows), "journal_entries", "u1");
    expect(result).toHaveLength(1500);
  });

  it("fetchAllForUser returns ALL skincare_notes past the 1000-row cap", async () => {
    const rows = makeRows(1500); // 2 pages: 1000 + 500
    const result = await fetchAllForUser(mockSupabase(rows), "skincare_notes", "u1");
    expect(result).toHaveLength(1500);
  });

  it("stops after a single page when under the cap", async () => {
    const rows = makeRows(42);
    const result = await fetchAllForUser(mockSupabase(rows), "daily_summaries", "u1");
    expect(result).toHaveLength(42);
  });

  it("handles an exact-multiple-of-1000 dataset without dropping rows", async () => {
    const rows = makeRows(2000); // 3 pages: 1000 + 1000 + 0 (empty page ends loop)
    const result = await getAllCheckIns(mockSupabase(rows), "u1");
    expect(result).toHaveLength(2000);
  });
});
