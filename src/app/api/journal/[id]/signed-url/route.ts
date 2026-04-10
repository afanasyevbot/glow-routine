import { createServerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * GET /api/journal/[id]/signed-url
 *
 * Returns a fresh signed URL (1-hour expiry) for the journal entry's photo.
 * Verifies the entry belongs to the authenticated user before issuing a URL.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    // Fetch the journal entry — RLS ensures only the owner can read it
    const { data: entry, error: fetchError } = await supabase
      .from("journal_entries")
      .select("photo_path, user_id")
      .eq("id", id)
      .single();

    if (fetchError || !entry) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }

    if (entry.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: urlData, error: urlError } = await supabase.storage
      .from("selfies")
      .createSignedUrl(entry.photo_path, 3600); // 1-hour expiry

    if (urlError || !urlData) {
      throw urlError ?? new Error("Failed to generate signed URL");
    }

    return NextResponse.json({ signedUrl: urlData.signedUrl });
  } catch (err) {
    console.error("[journal/signed-url] error:", err);
    return NextResponse.json({ error: "Failed to generate signed URL" }, { status: 500 });
  }
}
