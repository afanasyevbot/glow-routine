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
    if (items.length > 200) {
      return NextResponse.json({ error: "too many items (max 200)" }, { status: 400 });
    }

    // Validate each item, dedupe by id (last-write-wins)
    const byId = new Map<string, number>();
    for (const item of items) {
      if (
        typeof item?.id !== "string" ||
        item.id.length === 0 ||
        !Number.isInteger(item?.step_order) ||
        item.step_order < 0 ||
        item.step_order > 10_000
      ) {
        return NextResponse.json(
          { error: "each item needs string id and integer step_order (0-10000)" },
          { status: 400 }
        );
      }
      byId.set(item.id, item.step_order);
    }

    // Batch update — RLS ensures user can only update their own items
    const promises = Array.from(byId, ([id, step_order]) =>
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
