import type { SupabaseClient } from "@supabase/supabase-js";
import type { RoutineItem } from "./routines";

// ─── Default product lifespans by category (days of daily use) ───────────────
const DEFAULT_DAYS: Record<string, number> = {
  cleanser:    60,
  toner:       60,
  serum:       60,
  moisturizer: 60,
  spf:         30,
  treatment:   90,
  vitamin:     30,
  other:       60,
};

export type ReplenishStatus = "ok" | "low" | "critical" | "unknown";

export interface ReplenishInfo {
  daysLeft:     number | null;
  runOutDate:   string | null;
  status:       ReplenishStatus;
  pctRemaining: number | null;
}

export function getReplenishInfo(item: RoutineItem): ReplenishInfo {
  if (!item.started_at) {
    return { daysLeft: null, runOutDate: null, status: "unknown", pctRemaining: null };
  }

  const estimatedDays = item.estimated_days ?? DEFAULT_DAYS[item.category] ?? 60;
  const started = new Date(item.started_at + "T12:00:00Z");
  const runOut  = new Date(started);
  runOut.setDate(runOut.getDate() + estimatedDays);

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const daysLeft   = Math.max(0, Math.round((runOut.getTime() - today.getTime()) / 86_400_000));
  const runOutDate = runOut.toISOString().split("T")[0];
  const pctRemaining = Math.min(100, Math.round((daysLeft / estimatedDays) * 100));

  let status: ReplenishStatus = "ok";
  if (daysLeft <= 7)       status = "critical";
  else if (daysLeft <= 14) status = "low";

  return { daysLeft, runOutDate, status, pctRemaining };
}

export async function updateReplenishmentDetails(
  supabase: SupabaseClient,
  itemId: string,
  details: { started_at?: string | null; estimated_days?: number | null; purchase_url?: string; bottle_size_ml?: number }
) {
  const { data, error } = await supabase
    .from("routine_items")
    .update(details)
    .eq("id", itemId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export function defaultDaysForCategory(category: string): number {
  return DEFAULT_DAYS[category] ?? 60;
}
