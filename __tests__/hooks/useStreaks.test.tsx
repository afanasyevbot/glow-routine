import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

type Row = Record<string, unknown>;

// Faithfully simulates PostgREST: orders by the requested keys and slices by
// .range(), so pagination logic in getCheckInsSince is exercised for real.
function makeSupabaseStub(tables: { routine_items: Row[]; check_ins: Row[] }) {
  return {
    from(table: keyof typeof tables) {
      const builder = {
        _rows: [...tables[table]],
        _from: null as number | null,
        _to: null as number | null,
        select() { return this; },
        eq() { return this; },
        gte() { return this; },
        order(col: string, opts?: { ascending?: boolean }) {
          const asc = opts?.ascending !== false;
          this._rows.sort((a, b) => {
            const av = String(a[col] ?? "");
            const bv = String(b[col] ?? "");
            if (av === bv) return 0;
            return (av < bv ? -1 : 1) * (asc ? 1 : -1);
          });
          return this;
        },
        range(from: number, to: number) {
          this._from = from;
          this._to = to;
          return this;
        },
        then(resolve: (v: { data: Row[]; error: null }) => void) {
          // PostgREST caps unpaginated responses at 1000 rows. Simulating this
          // makes the pagination regression test fail if the fix is reverted.
          const rows =
            this._from !== null && this._to !== null
              ? this._rows.slice(this._from, this._to + 1)
              : this._rows.slice(0, 1000);
          resolve({ data: rows, error: null });
        },
      };
      return builder;
    },
  };
}

vi.mock("@/lib/supabase/client", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/date", async () => {
  const actual = await vi.importActual<typeof import("@/lib/date")>("@/lib/date");
  return { ...actual, todayKey: () => "2026-04-25" };
});

import { createClient } from "@/lib/supabase/client";
import { useStreaks } from "@/hooks/useStreaks";

describe("useStreaks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 0 streak when there is no user", async () => {
    vi.mocked(createClient).mockReturnValue(makeSupabaseStub({ routine_items: [], check_ins: [] }) as never);
    const { result } = renderHook(() => useStreaks(null));
    await waitFor(() => expect(result.current.loading).toBe(true));
    expect(result.current.streak).toBe(0);
  });

  it("computes streak from raw data, surviving partial days above 25%", async () => {
    const items: Row[] = Array.from({ length: 4 }, (_, i) => ({
      id: `i${i}`,
      frequency: "daily",
      created_at: "2026-04-01T00:00:00Z",
      deleted_at: null,
    }));
    // Yesterday: 1/4 done = 25% → active
    // Day before: 3/4 done = 75% → active
    // Day before that: 0 done → broken
    const checkIns: Row[] = [
      { routine_item_id: "i0", date: "2026-04-24", completed: true },
      { routine_item_id: "i0", date: "2026-04-23", completed: true },
      { routine_item_id: "i1", date: "2026-04-23", completed: true },
      { routine_item_id: "i2", date: "2026-04-23", completed: true },
    ];
    vi.mocked(createClient).mockReturnValue(
      makeSupabaseStub({ routine_items: items, check_ins: checkIns }) as never,
    );

    const { result } = renderHook(() => useStreaks("user-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.streak).toBe(2);
  });

  it("computes a long streak when check-ins exceed the 1000-row page cap", async () => {
    // Regression: an active user (~25 items/day) crosses 1000 check-ins in the
    // 90-day window after ~6 weeks. An unpaginated fetch returned the oldest
    // 1000 rows, dropping recent days, so the streak collapsed to 0.
    // Mocked today = 2026-04-25. Build 44 perfect days ending yesterday.
    const ITEMS = 25;
    const items: Row[] = Array.from({ length: ITEMS }, (_, i) => ({
      id: `i${i}`,
      frequency: "daily",
      created_at: "2026-01-01T00:00:00Z",
      deleted_at: null,
    }));

    // 2026-03-12 .. 2026-04-24 inclusive = 44 days; 44 * 25 = 1100 rows (> 1000).
    const checkIns: Row[] = [];
    const start = new Date("2026-03-12T12:00:00Z");
    for (let d = 0; d < 44; d++) {
      const day = new Date(start);
      day.setUTCDate(start.getUTCDate() + d);
      const date = day.toISOString().slice(0, 10);
      for (let i = 0; i < ITEMS; i++) {
        checkIns.push({ routine_item_id: `i${i}`, date, completed: true });
      }
    }
    expect(checkIns.length).toBe(1100);

    vi.mocked(createClient).mockReturnValue(
      makeSupabaseStub({ routine_items: items, check_ins: checkIns }) as never,
    );

    const { result } = renderHook(() => useStreaks("user-paged"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    // Today (04-25) has no check-ins → tolerated; streak counts back 44 days.
    expect(result.current.streak).toBe(44);
  });

  it("breaks streak when yesterday is below the 25% floor", async () => {
    const items: Row[] = Array.from({ length: 27 }, (_, i) => ({
      id: `i${i}`,
      frequency: "daily",
      created_at: "2026-04-01T00:00:00Z",
      deleted_at: null,
    }));
    // Yesterday: 1/27 ≈ 3.7% → broken
    const checkIns: Row[] = [
      { routine_item_id: "i0", date: "2026-04-24", completed: true },
    ];
    vi.mocked(createClient).mockReturnValue(
      makeSupabaseStub({ routine_items: items, check_ins: checkIns }) as never,
    );

    const { result } = renderHook(() => useStreaks("user-2"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.streak).toBe(0);
  });
});
