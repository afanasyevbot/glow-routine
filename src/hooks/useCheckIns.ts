"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCheckInsForDate, toggleCheckIn, type CheckIn } from "@/lib/db/checkins";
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

  // Tracks which itemIds have an in-flight toggle. Without this, a rapid
  // double-tap queues two writes — both flip from the same starting value,
  // so the second one re-flips and we end up with the wrong state plus a
  // wasted round-trip.
  const inFlightRef = useRef<Set<string>>(new Set());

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
    if (inFlightRef.current.has(itemId)) return;
    inFlightRef.current.add(itemId);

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
      // daily_summaries is recomputed by a Postgres trigger on check_ins.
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
    } finally {
      inFlightRef.current.delete(itemId);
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
