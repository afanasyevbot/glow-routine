import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin/is-admin";
import { buildStreakDebugRows } from "@/lib/admin/streak-debug";
import { getCheckInsSince } from "@/lib/db/checkins";
import { calculateStreakFromRaw, type StreakItem, type StreakCheckIn } from "@/lib/streak";

export const dynamic = "force-dynamic";

interface RoutineItemWithMeta extends StreakItem {
  name: string;
  tab: string;
}

export default async function StreakDebugPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/");
  const { userId } = await params;

  const today = new Date().toISOString().slice(0, 10);
  const since = new Date();
  since.setDate(since.getDate() - 90);
  const sinceKey = since.toISOString().slice(0, 10);

  const [{ data: items }, checkIns] = await Promise.all([
    supabase
      .from("routine_items")
      .select("id, name, tab, frequency, created_at, deleted_at")
      .eq("user_id", userId),
    // Paginated to avoid PostgREST's 1000-row cap silently dropping recent days.
    getCheckInsSince(supabase, userId, sinceKey, "routine_item_id, date, completed"),
  ]);
  const itemList = (items ?? []) as RoutineItemWithMeta[];
  const ciList = checkIns as unknown as StreakCheckIn[];
  const streak = calculateStreakFromRaw(itemList, ciList, today);
  const rows = buildStreakDebugRows(itemList, ciList, today, 30);
  const itemsById = new Map(itemList.map((it) => [it.id, it]));

  return (
    <div style={{ padding: 24, fontFamily: "system-ui", maxWidth: 1100 }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 8 }}>Streak debug</h1>
      <p style={{ color: "#666", marginBottom: 16 }}>User: {userId}</p>
      <p style={{ marginBottom: 20 }}>
        <strong>Computed streak:</strong> {streak} days
      </p>
      <table cellPadding={6} style={{ borderCollapse: "collapse", fontSize: 13, width: "100%" }}>
        <thead>
          <tr style={{ background: "#f5f0fa" }}>
            <th align="left">Date</th>
            <th>Expected</th>
            <th>Completed</th>
            <th>%</th>
            <th>Result</th>
            <th align="left">Missing items</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.date} style={{ borderTop: "1px solid #eee" }}>
              <td>{r.date}</td>
              <td align="center">{r.expected}</td>
              <td align="center">{r.completed}</td>
              <td align="center">{r.pct}%</td>
              <td
                align="center"
                style={{
                  color: r.result === "broken" ? "crimson" : r.result === "active" ? "green" : "#888",
                  fontWeight: 600,
                }}
              >
                {r.result}
              </td>
              <td>
                {r.missingItemIds
                  .map((id) => {
                    const it = itemsById.get(id);
                    return it ? `${it.name} (${it.tab})` : id;
                  })
                  .join(", ")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
