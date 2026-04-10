import type { OfflineQueue, QueuedAction } from "./queue";
import { createClient } from "@/lib/supabase/client";

const MAX_RETRIES = 3;

export async function processQueue(queue: OfflineQueue): Promise<{
  processed: number;
  failed: number;
}> {
  const items = await queue.getAll();
  let processed = 0;
  let failed = 0;

  const supabase = createClient();

  for (const item of items) {
    const retries = (item.payload._retries as number) || 0;

    if (retries >= MAX_RETRIES) {
      console.error("[offline-sync] Max retries reached, dropping:", item);
      await queue.remove(item.id);
      failed++;
      continue;
    }

    try {
      await processItem(supabase, item);
      await queue.remove(item.id);
      processed++;
    } catch (err) {
      console.error("[offline-sync] Failed to process:", item, err);
      item.payload._retries = retries + 1;
      failed++;
    }
  }

  return { processed, failed };
}

async function processItem(supabase: ReturnType<typeof createClient>, item: QueuedAction) {
  switch (item.type) {
    case "check_in": {
      const { itemId, date, completed } = item.payload as {
        itemId: string; date: string; completed: boolean;
      };
      const { error } = await supabase
        .from("check_ins")
        .upsert(
          {
            routine_item_id: itemId,
            date,
            completed,
            completed_at: completed ? new Date().toISOString() : null,
            user_id: (await supabase.auth.getUser()).data.user?.id,
          },
          { onConflict: "routine_item_id,date" }
        );
      if (error) throw error;
      break;
    }

    default:
      console.warn("[offline-sync] Unknown action type:", item.type);
  }
}
