import { createServerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createJournalEntry } from "@/lib/db/journal";

/**
 * POST /api/journal/upload
 * Multipart form: file (image), date (YYYY-MM-DD), note?, tags? (JSON array)
 *
 * Uploads photo to Supabase Storage `selfies` bucket and creates a journal entry.
 * Uses the server client so RLS still applies via the user's session.
 */
export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const date = formData.get("date") as string | null;
    const note = (formData.get("note") as string) ?? "";
    const tagsRaw = formData.get("tags") as string | null;

    if (!file) {
      return NextResponse.json({ error: "file is required" }, { status: 400 });
    }
    if (!date) {
      return NextResponse.json({ error: "date is required" }, { status: 400 });
    }

    let tags: string[] = [];
    if (tagsRaw) {
      try {
        tags = JSON.parse(tagsRaw);
      } catch {
        // ignore malformed tags
      }
    }

    const timestamp = Date.now();
    const photoPath = `${user.id}/${date}-${timestamp}.jpg`;

    const bytes = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from("selfies")
      .upload(photoPath, bytes, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const entry = await createJournalEntry(supabase, user.id, photoPath, date, note, tags);

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("[journal/upload] error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
