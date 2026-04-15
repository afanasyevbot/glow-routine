import { createServerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";

/**
 * GET /api/account/export
 * Returns all user data as a JSON file download.
 * GDPR data portability compliance.
 */
export async function GET(request: Request) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Rate-limit by user id so one user can't hammer the full-table scan.
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  const { success } = await checkRateLimit(`export:${user.id}:${ip}`);
  if (!success) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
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
