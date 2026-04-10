"use client";
import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  getRoutineItems,
  addRoutineItem,
  updateRoutineItem,
  deleteRoutineItem,
  reorderRoutineItems,
  type RoutineItem,
} from "@/lib/db/routines";
import type { Tab } from "@/lib/constants";

export function useRoutine(userId: string | null) {
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const fetchItems = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getRoutineItems(supabase, userId);
      setItems(data);
      setError(null);
    } catch (err) {
      setError("Couldn't load routine. Tap to retry.");
      console.error("[useRoutine] fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId, supabase]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const itemsByTab = (tab: Tab) =>
    items.filter((i) => i.tab === tab).sort((a, b) => a.step_order - b.step_order);

  async function addItem(input: { name: string; category: string; tab: string; dose: string; note: string }) {
    if (!userId) return;
    const item = await addRoutineItem(supabase, userId, input);
    setItems((prev) => [...prev, item]);
    return item;
  }

  async function editItem(itemId: string, input: { name: string; category: string; tab: string; dose: string; note: string }) {
    const updated = await updateRoutineItem(supabase, itemId, input);
    setItems((prev) => prev.map((i) => (i.id === itemId ? updated : i)));
  }

  async function removeItem(itemId: string) {
    await deleteRoutineItem(supabase, itemId);
    setItems((prev) => prev.filter((i) => i.id !== itemId));
  }

  async function reorder(tab: Tab, orderedIds: string[]) {
    const updates = orderedIds.map((id, idx) => ({ id, step_order: idx + 1 }));
    await reorderRoutineItems(supabase, updates);
    setItems((prev) => {
      const other = prev.filter((i) => i.tab !== tab);
      const reordered = orderedIds.map((id, idx) => {
        const item = prev.find((i) => i.id === id)!;
        return { ...item, step_order: idx + 1 };
      });
      return [...other, ...reordered];
    });
  }

  return { items, itemsByTab, addItem, editItem, removeItem, reorder, loading, error, refetch: fetchItems };
}
