import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin/is-admin";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/");

  const params = await searchParams;
  const lookup = params.email?.trim().toLowerCase();
  let target: { id: string; email: string } | null = null;
  let lookupError: string | null = null;
  if (lookup) {
    const { data, error } = await supabase.rpc("admin_lookup_user_by_email", { p_email: lookup });
    if (error) lookupError = error.message;
    else if (data?.[0]) target = { id: data[0].id, email: data[0].email };
    else lookupError = "No user with that email.";
  }

  const { data: dropsData } = await supabase.rpc("admin_recent_streak_drops");
  const drops = (dropsData ?? []) as Array<{
    user_id: string;
    email: string;
    streak_today: number;
    streak_yesterday: number;
    drop: number;
  }>;

  return (
    <div style={{ padding: 24, fontFamily: "system-ui", maxWidth: 720 }}>
      <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 16 }}>Admin · Streak Debug</h1>
      <form>
        <label>
          User email{" "}
          <input
            name="email"
            defaultValue={lookup ?? ""}
            style={{ marginLeft: 8, padding: 6, border: "1px solid #ccc", borderRadius: 4, width: 280 }}
          />
        </label>
        <button type="submit" style={{ marginLeft: 8, padding: "6px 12px" }}>Look up</button>
      </form>
      {lookupError && <p style={{ color: "crimson", marginTop: 12 }}>{lookupError}</p>}
      {target && (
        <p style={{ marginTop: 12 }}>
          <a href={`/admin/streak-debug/${target.id}`} style={{ color: "#7a4d8e" }}>
            View streak evaluation for {target.email}
          </a>
        </p>
      )}

      <h2 style={{ fontSize: 18, fontWeight: 600, marginTop: 32 }}>Streak drops since yesterday</h2>
      {drops.length === 0 ? (
        <p style={{ color: "#666", marginTop: 8 }}>No drops of 2+ days.</p>
      ) : (
        <table style={{ marginTop: 8, borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
              <th style={{ padding: 6 }}>Email</th>
              <th style={{ padding: 6 }}>Yesterday</th>
              <th style={{ padding: 6 }}>Today</th>
              <th style={{ padding: 6 }}>Drop</th>
              <th style={{ padding: 6 }}></th>
            </tr>
          </thead>
          <tbody>
            {drops.map((d) => (
              <tr key={d.user_id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                <td style={{ padding: 6 }}>{d.email}</td>
                <td style={{ padding: 6 }}>{d.streak_yesterday}</td>
                <td style={{ padding: 6 }}>{d.streak_today}</td>
                <td style={{ padding: 6, color: "crimson" }}>−{d.drop}</td>
                <td style={{ padding: 6 }}>
                  <a href={`/admin/streak-debug/${d.user_id}`} style={{ color: "#7a4d8e" }}>debug</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
