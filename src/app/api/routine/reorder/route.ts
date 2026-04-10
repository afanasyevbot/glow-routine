import { createServerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * PATCH /api/routine/reorder
 * Body: { items: [{ id: string, step_order: number }] }
 *
 * Batch-updates step_order for routine items in a single tab.
 * Uses the server client so RLS still applies via the user's session.
 */
export async function PATCH(request: Request) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { items } = await request.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "items array required" }, { status: 400 });
    }

    // Validate each item has id and step_order
    for (const item of items) {
      if (!item.id || typeof item.step_order !== "number") {
        return NextResponse.json({ error: "Each item needs id and step_order" }, { status: 400 });
      }
    }

    // Batch update — RLS ensures user can only update their own items
    const promises = items.map(({ id, step_order }: { id: string; step_order: number }) =>
      supabase.from("routine_items").update({ step_order }).eq("id", id)
    );

    const results = await Promise.all(promises);
    const errors = results.filter((r) => r.error);
    if (errors.length > 0) throw errors[0].error;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[reorder] error:", err);
    return NextResponse.json({ error: "Failed to reorder" }, { status: 500 });
  }
}
