"use client";
import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { getRecentSummaries, calculateStreak, type DailySummary } from "@/lib/db/summaries";

export function useStreaks(userId: string | null) {
  const [summaries, setSummaries] = useState<DailySummary[]>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchStreaks = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getRecentSummaries(supabase, userId, 60);
      setSummaries(data);
      setStreak(calculateStreak(data));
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
      d.setUTCDate(today.getUTCDate() - i);
      const key = d.toISOString().split("T")[0];
      const summary = summaries.find((s) => s.date === key);
      result.push({
        letter: days[d.getUTCDay()],
        pct: summary?.completion_pct ?? 0,
        isToday: i === 0,
        date: key,
      });
    }
    return result;
  }

  return { streak, summaries, totalPerfectDays, getWeekData, loading, refetch: fetchStreaks };
}
