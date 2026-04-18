"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCheckInsForDate, toggleCheckIn, type CheckIn } from "@/lib/db/checkins";
import { computeDaySummary, upsertDailySummary } from "@/lib/db/summaries";
import { useOfflineSync, OFFLINE_SYNC_COMPLETE_EVENT } from "@/hooks/useOfflineSync";
import { todayKey, isItemExpectedToday } from "@/lib/date";
import type { RoutineItem } from "@/lib/db/routines";

export function useCheckIns(userId: string | null, routineItems: RoutineItem[], onMutate?: () => void) {
  const [checkIns, setCheckIns] = useState<Map<string, boolean>>(new Map());
  const [loading, setLoading] = useState(true);
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;
  const { enqueue, online } = useOfflineSync();
  const date = todayKey();

  // Ref mirrors the latest checkIns map so async code reads fresh state
  // instead of a stale closure. Fixes a drift bug where two rapid toggles
  // could persist a daily_summary missing one of the completions.
  const checkInsRef = useRef(checkIns);
  checkInsRef.current = checkIns;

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

  // Refetch once the offline queue drains so check-ins written offline
  // are visible and any server-side upserts take precedence.
  useEffect(() => {
    const handler = () => { fetchCheckIns(); };
    window.addEventListener(OFFLINE_SYNC_COMPLETE_EVENT, handler);
    return () => window.removeEventListener(OFFLINE_SYNC_COMPLETE_EVENT, handler);
  }, [fetchCheckIns]);

  const isCompleted = (itemId: string) => checkIns.get(itemId) ?? false;

  async function toggle(itemId: string) {
    if (!userId) return;
    const current = isCompleted(itemId);
    const newVal = !current;

    // Optimistic update — also update the ref so concurrent toggles see it
    const nextMap = new Map(checkInsRef.current).set(itemId, newVal);
    checkInsRef.current = nextMap;
    setCheckIns(nextMap);

    try {
      if (!online) {
        // Queue for later sync when offline
        await enqueue("check_in", { itemId, date, completed: newVal });
        return;
      }

      await toggleCheckIn(supabase, userId, itemId, date, newVal);
      navigator.vibrate?.(30);

      // Update daily summary from the ref so rapid toggles don't race.
      // Only count items expected today — rest-day every_other_day items
      // shouldn't inflate the total or block a perfect day.
      const expectedItems = routineItems.filter(
        (i) => i.is_active && isItemExpectedToday(i.frequency)
      );
      const latest = checkInsRef.current;
      const completedCount = expectedItems.filter((i) => latest.get(i.id) ?? false).length;
      const summary = computeDaySummary(expectedItems.length, completedCount);
      await upsertDailySummary(supabase, userId, date, summary);
      onMutate?.();
    } catch (err) {
      // Queue for later sync on network failure
      try {
        await enqueue("check_in", { itemId, date, completed: newVal });
      } catch {
        // If even queueing fails, revert optimistic update
        const revertedMap = new Map(checkInsRef.current).set(itemId, current);
        checkInsRef.current = revertedMap;
        setCheckIns(revertedMap);
      }
      console.error("[useCheckIns] toggle error:", err);
    }
  }

  // Compute progress for a specific tab. Rest-day every_other_day items
  // are excluded so they don't block a tab from reaching 100%.
  function tabProgress(tabItems: RoutineItem[]) {
    const expected = tabItems.filter((i) => isItemExpectedToday(i.frequency));
    const total = expected.length;
    const done = expected.filter((i) => isCompleted(i.id)).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  }

  return { isCompleted, toggle, tabProgress, loading, refetch: fetchCheckIns };
}
