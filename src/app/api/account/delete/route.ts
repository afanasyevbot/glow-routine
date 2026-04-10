import { createServerSupabase } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/**
 * DELETE /api/account/delete
 *
 * Deletes user's account and ALL associated data:
 * 1. All photos from storage
 * 2. All database records (cascade handles most)
 * 3. Auth user (requires service role key)
 *
 * GDPR compliance: complete data erasure.
 *
 * Risk: This is irreversible. The client must confirm with the user
 * before calling this endpoint.
 */
export async function DELETE(request: Request) {
  // Rate limit: 3 attempts per hour per IP
  const { checkRateLimit } = await import("@/lib/rate-limit");
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  const { success } = await checkRateLimit(`delete-account:${ip}`);
  if (!success) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // 1. Delete all photos from storage
    const { data: files } = await supabase.storage
      .from("selfies")
      .list(user.id);

    if (files && files.length > 0) {
      const paths = files.map((f) => `${user.id}/${f.name}`);
      await supabase.storage.from("selfies").remove(paths);
    }

    // 2. Delete auth user (requires service role)
    // DB records cascade-delete from profiles → auth.users FK
    const adminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const { error } = await adminClient.auth.admin.deleteUser(user.id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[account/delete] error:", err);
    return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
  }
}
