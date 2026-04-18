"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getRecentSummaries, calculateStreak, healRecentSummaries, type DailySummary } from "@/lib/db/summaries";
import { dateKey } from "@/lib/date";

export function useStreaks(userId: string | null) {
  const [summaries, setSummaries] = useState<DailySummary[]>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;

  const healedRef = useRef(false);
  const fetchStreaks = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      // One-shot heal per session: recompute recent daily_summaries from
      // check_ins so old rows written before the every_other_day fix don't
      // permanently break the streak chain.
      if (!healedRef.current) {
        healedRef.current = true;
        try { await healRecentSummaries(supabase, userId, 60); } catch (e) {
          console.warn("[useStreaks] heal failed:", e);
        }
      }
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
