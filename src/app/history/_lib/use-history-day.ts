"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import type { RoutineItem } from "@/lib/db/routines";
import type { CheckIn } from "@/lib/db/checkins";

/**
 * Fetches the user's active routine items once, then check-ins for the
 * currently selected date. Kept separate from useCheckIns/useRoutine because
 * those operate on "today"; history needs an arbitrary date.
 */
export function useHistoryDay(selectedDate: string) {
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;

  const [userId, setUserId] = useState<string | null>(null);
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, [supabase]);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from("routine_items")
      .select("id, name, category, tab, step_order, is_active, dose, note")
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("tab")
      .order("step_order")
      .then(({ data }: { data: RoutineItem[] | null }) => setItems(data ?? []));
  }, [userId, supabase]);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    supabase
      .from("check_ins")
      .select("id, routine_item_id, date, completed")
      .eq("user_id", userId)
      .eq("date", selectedDate)
      .then(({ data }: { data: CheckIn[] | null }) => {
        setCheckIns(data ?? []);
        setLoading(false);
      });
  }, [userId, selectedDate, supabase]);

  return { items, checkIns, loading };
}
