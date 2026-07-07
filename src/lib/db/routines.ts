import type { SupabaseClient } from "@supabase/supabase-js";
import { validateRoutineItem } from "@/lib/validators";

export type Frequency = "daily" | "every_other_day" | "weekly";

export interface RoutineItem {
  id: string;
  user_id: string;
  name: string;
  category: string;
  tab: string;
  dose: string;
  note: string;
  frequency: Frequency;
  step_order: number;
  is_active: boolean;
  created_at: string;
  deleted_at: string | null;
  // Replenishment fields
  started_at: string | null;
  bottle_size_ml: number | null;
  estimated_days: number | null;
  purchase_url: string | null;
}

export async function getRoutineItems(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("routine_items")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("step_order", { ascending: true });

  if (error) throw error;
  return data as RoutineItem[];
}

export async function addRoutineItem(
  supabase: SupabaseClient,
  userId: string,
  input: { name: string; category: string; tab: string; dose: string; note: string; frequency?: string }
) {
  const validation = validateRoutineItem(input);
  if (!validation.success) throw new Error(validation.error);

  // Get next step_order for this tab
  const { data: existing } = await supabase
    .from("routine_items")
    .select("step_order")
    .eq("user_id", userId)
    .eq("tab", input.tab)
    .eq("is_active", true)
    .order("step_order", { ascending: false })
    .limit(1);

  const nextOrder = (existing?.[0]?.step_order ?? 0) + 1;
  const frequency =
    input.frequency === "every_other_day" || input.frequency === "weekly"
      ? input.frequency
      : "daily";

  const { data, error } = await supabase
    .from("routine_items")
    .insert({
      user_id: userId,
      ...validation.data,
      frequency,
      step_order: nextOrder,
    })
    .select()
    .single();

  if (error) throw new Error(mapInsertError(error));
  return data as RoutineItem;
}

export async function updateRoutineItem(
  supabase: SupabaseClient,
  itemId: string,
  input: { name: string; category: string; tab: string; dose: string; note: string; frequency?: string }
) {
  const validation = validateRoutineItem(input);
  if (!validation.success) throw new Error(validation.error);

  const frequency =
    input.frequency === "every_other_day" || input.frequency === "weekly"
      ? input.frequency
      : "daily";

  const { data, error } = await supabase
    .from("routine_items")
    .update({ ...validation.data, frequency })
    .eq("id", itemId)
    .select()
    .single();

  if (error) throw error;
  return data as RoutineItem;
}

export async function deleteRoutineItem(supabase: SupabaseClient, itemId: string) {
  // Soft delete — set deleted_at so streak logic can still reconstruct
  // the expected set for dates before the delete.
  const { error } = await supabase
    .from("routine_items")
    .update({ is_active: false, deleted_at: new Date().toISOString() })
    .eq("id", itemId);

  if (error) throw error;
}

export function mapInsertError(err: { code?: string; message?: string }): string {
  if (err?.code === "23505") {
    return "That item is already in your routine for this tab.";
  }
  return err?.message ?? "Something went wrong.";
}

export async function reorderRoutineItems(
  supabase: SupabaseClient,
  items: { id: string; step_order: number }[]
) {
  // Batch update step_order for all items
  // Tradeoff: N individual updates vs. a single RPC call.
  // For typical routine sizes (5-15 items), N updates is fine.
  // If this becomes a bottleneck, move to an RPC function.
  const promises = items.map(({ id, step_order }) =>
    supabase.from("routine_items").update({ step_order }).eq("id", id)
  );

  const results = await Promise.all(promises);
  const errors = results.filter((r) => r.error);
  if (errors.length > 0) throw errors[0].error;
}
