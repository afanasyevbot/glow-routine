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
  daysLeft:    number | null;   // null if started_at not set
  runOutDate:  string | null;   // ISO date string
  status:      ReplenishStatus;
  pctRemaining: number | null;  // 0–100
}

/**
 * Calculate replenishment info for a single routine item.
 * - "low"      = ≤ 14 days remaining
 * - "critical" = ≤ 7 days remaining
 * - "ok"       = more than 14 days
 * - "unknown"  = started_at not set
 */
export function getReplenishInfo(item: RoutineItem): ReplenishInfo {
  if (!item.started_at) {
    return { daysLeft: null, runOutDate: null, status: "unknown", pctRemaining: null };
  }

  const estimatedDays = item.estimated_days ?? DEFAULT_DAYS[item.category] ?? 60;
  const started = new Date(item.started_at + "T12:00:00Z");
  const runOut  = new Date(started);
  runOut.setDate(runOut.getDate() + estimatedDays);

  const today   = new Date();
  today.setHours(12, 0, 0, 0);
  const daysLeft = Math.max(0, Math.round((runOut.getTime() - today.getTime()) / 86_400_000));
  const runOutDate = runOut.toISOString().split("T")[0];

  const pctRemaining = Math.min(100, Math.round((daysLeft / estimatedDays) * 100));

  let status: ReplenishStatus = "ok";
  if (daysLeft <= 7)  status = "critical";
  else if (daysLeft <= 14) status = "low";

  return { daysLeft, runOutDate, status, pctRemaining };
}

/** Mark a product as started today (or a specific date). */
export async function markProductStarted(
  supabase: SupabaseClient,
  itemId: string,
  startedAt?: string // ISO date, defaults to today
) {
  const date = startedAt ?? new Date().toISOString().split("T")[0];
  const { data, error } = await supabase
    .from("routine_items")
    .update({ started_at: date })
    .eq("id", itemId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Save purchase URL + optional bottle size. */
export async function updateReplenishmentDetails(
  supabase: SupabaseClient,
  itemId: string,
  details: { purchase_url?: string; bottle_size_ml?: number; estimated_days?: number }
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

/** Get all items that are running low or critical for a user. */
export function getLowStockItems(items: RoutineItem[]): Array<RoutineItem & { replenish: ReplenishInfo }> {
  return items
    .map((item) => ({ ...item, replenish: getReplenishInfo(item) }))
    .filter((item) => item.replenish.status === "low" || item.replenish.status === "critical")
    .sort((a, b) => (a.replenish.daysLeft ?? 999) - (b.replenish.daysLeft ?? 999));
}

/** Default estimated days for a category (exported for UI use). */
export function defaultDaysForCategory(category: string): number {
  return DEFAULT_DAYS[category] ?? 60;
}
