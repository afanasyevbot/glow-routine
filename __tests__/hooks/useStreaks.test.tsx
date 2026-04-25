import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

type Row = Record<string, unknown>;

function makeSupabaseStub(tables: { routine_items: Row[]; check_ins: Row[] }) {
  return {
    from(table: keyof typeof tables) {
      const builder = {
        _rows: tables[table],
        select() { return this; },
        eq() { return this; },
        gte() { return this; },
        then(resolve: (v: { data: Row[]; error: null }) => void) {
          resolve({ data: this._rows, error: null });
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
