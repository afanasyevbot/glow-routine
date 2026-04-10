"use client";
import { useEffect, useCallback, useState } from "react";
import { openDB } from "idb";
import { OfflineQueue, type QueueStore } from "@/lib/offline/queue";
import { processQueue } from "@/lib/offline/sync";

async function getStore(): Promise<QueueStore> {
  const db = await openDB("glow-routine-offline", 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("queue")) {
        db.createObjectStore("queue", { keyPath: "id" });
      }
    },
  });
  return {
    async getAll() { return db.getAll("queue"); },
    async put(item) { await db.put("queue", item); },
    async delete(id) { await db.delete("queue", id); },
    async clear() { await db.clear("queue"); },
  };
}

export function useOfflineSync() {
  const [online, setOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [syncing, setSyncing] = useState(false);
  const [queueSize, setQueueSize] = useState(0);

  const sync = useCallback(async () => {
    setSyncing(true);
    try {
      const store = await getStore();
      const queue = new OfflineQueue(store);
      const size = await queue.size();
      if (size === 0) return;
      await processQueue(queue);
      setQueueSize(await queue.size());
    } catch (err) {
      console.error("[offline-sync] sync error:", err);
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => { setOnline(true); sync(); };
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Sync on mount if online
    if (navigator.onLine) sync();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [sync]);

  async function enqueue(type: "check_in" | "add_item" | "edit_item" | "delete_item", payload: Record<string, unknown>) {
    const store = await getStore();
    const queue = new OfflineQueue(store);
    await queue.enqueue({ type, payload });
    setQueueSize(await queue.size());
  }

  return { online, syncing, queueSize, enqueue };
}
