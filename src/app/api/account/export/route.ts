import { createServerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAllCheckIns } from "@/lib/db/checkins";
import { fetchAllForUser } from "@/lib/db/paginate";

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

  // High-volume tables (check_ins, daily_summaries, journal_entries) are
  // fetched with pagination — a plain `.select()` silently caps at 1000 rows,
  // which would truncate an active user's export. routine_items is bounded
  // (a handful of products) so a single select is safe there.
  const [profile, routines, checkIns, summaries, journal, notes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("routine_items").select("*").eq("user_id", user.id),
    getAllCheckIns(supabase, user.id),
    fetchAllForUser(supabase, "daily_summaries", user.id),
    fetchAllForUser(supabase, "journal_entries", user.id),
    fetchAllForUser(supabase, "skincare_notes", user.id),
  ]);

  const exportData = {
    exported_at: new Date().toISOString(),
    profile: profile.data,
    routine_items: routines.data,
    check_ins: checkIns,
    daily_summaries: summaries,
    journal_entries: journal,
    skincare_notes: notes,
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="glow-routine-export.json"`,
    },
  });
}
