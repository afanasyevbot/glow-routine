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
    </div>
  );
}
