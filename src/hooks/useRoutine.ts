"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  getRoutineItems,
  addRoutineItem,
  updateRoutineItem,
  deleteRoutineItem,
  reorderRoutineItems,
  type RoutineItem,
} from "@/lib/db/routines";
import { useOfflineSync, OFFLINE_SYNC_COMPLETE_EVENT } from "@/hooks/useOfflineSync";
import type { Tab } from "@/lib/constants";

export function useRoutine(userId: string | null) {
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;
  const { enqueue } = useOfflineSync();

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

  // After the offline queue flushes, temp-id items need to be replaced with
  // real server rows. Listen for the sync-complete signal and refetch.
  useEffect(() => {
    const handler = () => { fetchItems(); };
    window.addEventListener(OFFLINE_SYNC_COMPLETE_EVENT, handler);
    return () => window.removeEventListener(OFFLINE_SYNC_COMPLETE_EVENT, handler);
  }, [fetchItems]);

  const itemsByTab = (tab: Tab) =>
    items.filter((i) => i.tab === tab).sort((a, b) => a.step_order - b.step_order);

  async function addItem(input: { name: string; category: string; tab: string; dose: string; note: string; frequency?: string }) {
    if (!userId) return;
    try {
      const item = await addRoutineItem(supabase, userId, input);
      setItems((prev) => [...prev, item]);
      return item;
    } catch (err) {
      // Offline / server error: enqueue AND insert a temp local item so the
      // user sees their add immediately. The temp id is replaced when the
      // queue flushes and refetch runs.
      await enqueue("add_item", { userId, input });
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const tempItem = {
        id: tempId,
        user_id: userId,
        name: input.name,
        category: input.category,
        tab: input.tab,
        dose: input.dose,
        note: input.note,
        step_order: 9999,
        is_active: true,
        frequency: input.frequency ?? "daily",
      } as RoutineItem;
      setItems((prev) => [...prev, tempItem]);
      console.error("[useRoutine] addItem error, queued offline:", err);
      return tempItem;
    }
  }

  async function editItem(itemId: string, input: { name: string; category: string; tab: string; dose: string; note: string; frequency?: string }) {
    try {
      const updated = await updateRoutineItem(supabase, itemId, input);
      setItems((prev) => prev.map((i) => (i.id === itemId ? updated : i)));
    } catch (err) {
      await enqueue("edit_item", { itemId, input });
      setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, ...input } as RoutineItem : i)));
      console.error("[useRoutine] editItem error, queued offline:", err);
    }
  }

  async function removeItem(itemId: string) {
    // Snapshot so we can restore on unexpected failures (e.g. RLS denial)
    const snapshot = items;
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    try {
      await deleteRoutineItem(supabase, itemId);
    } catch (err) {
      // If offline, queue the delete and keep the optimistic removal
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await enqueue("delete_item", { itemId });
        console.error("[useRoutine] removeItem queued offline:", err);
        return;
      }
      // Online failure (server rejected) — restore UI so state matches server
      setItems(snapshot);
      setError("Couldn't delete item. Tap to retry.");
      console.error("[useRoutine] removeItem error, reverted:", err);
    }
  }

  async function reorder(tab: Tab, orderedIds: string[]) {
    setItems((prev) => {
      const other = prev.filter((i) => i.tab !== tab);
      const reordered = orderedIds.map((id, idx) => {
        const item = prev.find((i) => i.id === id)!;
        return { ...item, step_order: idx + 1 };
      });
      return [...other, ...reordered];
    });
    const updates = orderedIds.map((id, idx) => ({ id, step_order: idx + 1 }));
    reorderRoutineItems(supabase, updates).catch((err) => {
      console.error("[useRoutine] reorder error:", err);
    });
  }

  return { items, itemsByTab, addItem, editItem, removeItem, reorder, loading, error, refetch: fetchItems };
}
