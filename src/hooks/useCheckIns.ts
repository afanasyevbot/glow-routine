"use client";
import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCheckInsForDate, toggleCheckIn, type CheckIn } from "@/lib/db/checkins";
import { computeDaySummary, upsertDailySummary } from "@/lib/db/summaries";
import type { RoutineItem } from "@/lib/db/routines";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function useCheckIns(userId: string | null, routineItems: RoutineItem[]) {
  const [checkIns, setCheckIns] = useState<Map<string, boolean>>(new Map());
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const date = todayKey();

  const fetchCheckIns = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getCheckInsForDate(supabase, userId, date);
      const map = new Map<string, boolean>();
      data.forEach((ci: CheckIn) => map.set(ci.routine_item_id, ci.completed));
      setCheckIns(map);
    } catch (err) {
      console.error("[useCheckIns] fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId, date, supabase]);

  useEffect(() => { fetchCheckIns(); }, [fetchCheckIns]);

  const isCompleted = (itemId: string) => checkIns.get(itemId) ?? false;

  async function toggle(itemId: string) {
    if (!userId) return;
    const current = isCompleted(itemId);
    const newVal = !current;

    // Optimistic update
    setCheckIns((prev) => new Map(prev).set(itemId, newVal));

    try {
      await toggleCheckIn(supabase, userId, itemId, date, newVal);

      // Update daily summary
      const activeItems = routineItems.filter((i) => i.is_active);
      const completedCount = activeItems.filter((i) =>
        i.id === itemId ? newVal : (checkIns.get(i.id) ?? false)
      ).length;
      const summary = computeDaySummary(activeItems.length, completedCount);
      await upsertDailySummary(supabase, userId, date, summary);
    } catch (err) {
      // Revert optimistic update
      setCheckIns((prev) => new Map(prev).set(itemId, current));
      console.error("[useCheckIns] toggle error:", err);
    }
  }

  // Compute progress for a specific tab
  function tabProgress(tabItems: RoutineItem[]) {
    const total = tabItems.length;
    const done = tabItems.filter((i) => isCompleted(i.id)).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  }

  return { isCompleted, toggle, tabProgress, loading, refetch: fetchCheckIns };
}
