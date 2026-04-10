import { createServerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * GET /api/account/export
 * Returns all user data as a JSON file download.
 * GDPR data portability compliance.
 */
export async function GET() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profile, routines, checkIns, summaries, journal] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("routine_items").select("*").eq("user_id", user.id),
    supabase.from("check_ins").select("*").eq("user_id", user.id),
    supabase.from("daily_summaries").select("*").eq("user_id", user.id),
    supabase.from("journal_entries").select("*").eq("user_id", user.id),
  ]);

  const exportData = {
    exported_at: new Date().toISOString(),
    profile: profile.data,
    routine_items: routines.data,
    check_ins: checkIns.data,
    daily_summaries: summaries.data,
    journal_entries: journal.data,
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="glow-routine-export.json"`,
    },
  });
}
