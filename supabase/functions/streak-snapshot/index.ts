import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface Item {
  id: string;
  user_id: string;
  frequency: string | null;
  created_at: string;
  deleted_at: string | null;
}
interface CheckIn {
  user_id: string;
  routine_item_id: string;
  date: string;
  completed: boolean;
}

const ACTIVE_DAY_THRESHOLD = 0.25;
const LOOKBACK_DAYS = 90;

function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function prevDay(s: string): string {
  const d = new Date(s + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return dateKey(d);
}

function evaluate(items: Item[], completedByDate: Map<string, Set<string>>, date: string): "active" | "rest" | "broken" {
  const expected = items.filter((i) => {
    const created = i.created_at.slice(0, 10);
    if (created > date) return false;
    if (i.deleted_at && i.deleted_at.slice(0, 10) < date) return false;
    return true;
  });
  if (expected.length === 0) return "rest";
  const done = completedByDate.get(date) ?? new Set();
  let n = 0;
  for (const it of expected) if (done.has(it.id)) n++;
  if (n === 0) return "broken";
  return n / expected.length >= ACTIVE_DAY_THRESHOLD ? "active" : "broken";
}

function computeStreak(items: Item[], checkIns: CheckIn[], today: string): number {
  const byDate = new Map<string, Set<string>>();
  for (const c of checkIns) {
    if (!c.completed) continue;
    if (!byDate.has(c.date)) byDate.set(c.date, new Set());
    byDate.get(c.date)!.add(c.routine_item_id);
  }
  let cursor = today;
  if (evaluate(items, byDate, today) === "broken") cursor = prevDay(today);
  let streak = 0;
  for (let i = 0; i < LOOKBACK_DAYS; i++) {
    const r = evaluate(items, byDate, cursor);
    if (r === "active") streak++;
    else if (r === "broken") break;
    cursor = prevDay(cursor);
  }
  return streak;
}

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const today = dateKey(new Date());
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - LOOKBACK_DAYS);
  const sinceKey = dateKey(since);

  const { data: profiles, error: profilesErr } = await supabase
    .from("profiles").select("id");
  if (profilesErr) return new Response(JSON.stringify({ error: profilesErr }), { status: 500 });

  const rows: Array<{ user_id: string; computed_on: string; streak: number; expected_total: number; active_days: number }> = [];

  for (const p of profiles ?? []) {
    const [{ data: items }, { data: checkIns }] = await Promise.all([
      supabase.from("routine_items").select("id, frequency, created_at, deleted_at").eq("user_id", p.id),
      supabase.from("check_ins").select("routine_item_id, date, completed").eq("user_id", p.id).gte("date", sinceKey),
    ]);
    const itemList = (items ?? []) as Item[];
    const ciList = (checkIns ?? []).map((c) => ({ ...c, user_id: p.id })) as CheckIn[];
    const streak = computeStreak(itemList, ciList, today);
    rows.push({
      user_id: p.id,
      computed_on: today,
      streak,
      expected_total: itemList.filter((i) => !i.deleted_at).length,
      active_days: ciList.filter((c) => c.completed).length,
    });
  }

  if (rows.length > 0) {
    const { error } = await supabase.from("streak_snapshots").upsert(rows);
    if (error) return new Response(JSON.stringify({ error }), { status: 500 });
  }
  return new Response(JSON.stringify({ inserted: rows.length }), { headers: { "content-type": "application/json" } });
});
