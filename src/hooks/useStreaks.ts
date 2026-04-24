"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { DailySummary } from "@/lib/db/summaries";
import { calculateStreakFromRaw, type StreakItem, type StreakCheckIn } from "@/lib/streak";
import { dateKey, todayKey, isEveryOtherDayActiveForDate } from "@/lib/date";

const LOOKBACK_DAYS = 90;

function isExpectedOn(item: StreakItem, dateStr: string): boolean {
  const createdKey = item.created_at.slice(0, 10);
  if (createdKey > dateStr) return false;
  if (item.deleted_at) {
    const deletedKey = item.deleted_at.slice(0, 10);
    if (deletedKey < dateStr) return false;
  }
  if (item.frequency !== "every_other_day") return true;
  return isEveryOtherDayActiveForDate(new Date(dateStr + "T12:00:00"));
}

/**
 * Compute per-day summaries client-side from raw check-ins and items.
 * This replaces reading from the `daily_summaries` table for streak UI —
 * the table was corrupted by a session-time heal that used current items
 * for all past dates, retroactively breaking perfect days whenever a new
 * item was added.
 */
function computeSummariesFromRaw(
  items: StreakItem[],
  checkIns: StreakCheckIn[],
  today: string,
  days: number,
): DailySummary[] {
  const completedByDate = new Map<string, Set<string>>();
  for (const ci of checkIns) {
    if (!ci.completed) continue;
    if (!completedByDate.has(ci.date)) completedByDate.set(ci.date, new Set());
    completedByDate.get(ci.date)!.add(ci.routine_item_id);
  }

  const result: DailySummary[] = [];
  const cursor = new Date(today + "T12:00:00");
  for (let i = 0; i < days; i++) {
    const d = new Date(cursor);
    d.setDate(cursor.getDate() - i);
    const date = dateKey(d);
    const expected = items.filter((it) => isExpectedOn(it, date));
    const completedSet = completedByDate.get(date) ?? new Set<string>();
    const completed = expected.filter((it) => completedSet.has(it.id)).length;
    const total = expected.length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    result.push({
      date,
      total_items: total,
      completed_items: completed,
      completion_pct: pct,
      is_perfect_day: total > 0 && completed === total,
    });
  }
  return result;
}

export function useStreaks(userId: string | null) {
  const [summaries, setSummaries] = useState<DailySummary[]>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;

  const fetchStreaks = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const today = todayKey();
      const since = new Date(today + "T12:00:00");
      since.setDate(since.getDate() - LOOKBACK_DAYS);
      const sinceKey = dateKey(since);

      const [itemsRes, checkInsRes] = await Promise.all([
        supabase
          .from("routine_items")
          .select("id, frequency, created_at, deleted_at")
          .eq("user_id", userId),
        supabase
          .from("check_ins")
          .select("routine_item_id, date, completed")
          .eq("user_id", userId)
          .gte("date", sinceKey),
      ]);

      if (itemsRes.error) throw itemsRes.error;
      if (checkInsRes.error) throw checkInsRes.error;

      const items = (itemsRes.data ?? []) as StreakItem[];
      const checkIns = (checkInsRes.data ?? []) as StreakCheckIn[];

      const computed = computeSummariesFromRaw(items, checkIns, today, LOOKBACK_DAYS);
      setSummaries(computed);
      setStreak(calculateStreakFromRaw(items, checkIns, today));
    } catch (err) {
      console.error("[useStreaks] fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId, supabase]);

  useEffect(() => { fetchStreaks(); }, [fetchStreaks]);

  const totalPerfectDays = summaries.filter((s) => s.is_perfect_day).length;

  function getWeekData() {
    const days = ["S", "M", "T", "W", "T", "F", "S"];
    const today = new Date();
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = dateKey(d);
      const summary = summaries.find((s) => s.date === key);
      result.push({
        letter: days[d.getDay()],
        pct: summary?.completion_pct ?? 0,
        isToday: i === 0,
        date: key,
      });
    }
    return result;
  }

  return { streak, summaries, totalPerfectDays, getWeekData, loading, refetch: fetchStreaks };
}
