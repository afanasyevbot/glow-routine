import { createServerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createJournalEntry } from "@/lib/db/journal";
import { ALLOWED_IMAGE_TYPES as ALLOWED_LIST, MAX_UPLOAD_BYTES, journalPhotoPath } from "@/lib/upload-limits";

const ALLOWED_IMAGE_TYPES = new Set<string>(ALLOWED_LIST);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TAGS = 20;
const MAX_TAG_LEN = 40;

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
    if (!date || !ISO_DATE.test(date)) {
      return NextResponse.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
    }
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "file must be image/jpeg, image/png, or image/webp" },
        { status: 415 }
      );
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "file exceeds 10MB" }, { status: 413 });
    }

    let tags: string[] = [];
    if (tagsRaw) {
      try {
        const parsed = JSON.parse(tagsRaw);
        if (Array.isArray(parsed)) {
          tags = parsed
            .filter((t): t is string => typeof t === "string")
            .map((t) => t.trim())
            .filter((t) => t.length > 0 && t.length <= MAX_TAG_LEN)
            .slice(0, MAX_TAGS);
        }
      } catch {
        // ignore malformed tags
      }
    }

    const timestamp = Date.now();
    const photoPath = journalPhotoPath(user.id, date, timestamp);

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
