export interface QueuedAction {
  id: string;
  type: "check_in" | "add_item" | "edit_item" | "delete_item";
  payload: Record<string, unknown>;
  timestamp: number;
}

export interface QueueStore {
  getAll(): Promise<QueuedAction[]>;
  put(item: QueuedAction): Promise<void>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
}

export class OfflineQueue {
  constructor(private store: QueueStore) {}

  async enqueue(action: Omit<QueuedAction, "id" | "timestamp">): Promise<void> {
    const item: QueuedAction = {
      ...action,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };
    await this.store.put(item);
  }

  /**
   * Re-persist an existing queued action, preserving its id and timestamp.
   * Used by the sync loop to persist the retry counter across cycles.
   */
  async enqueueRaw(item: QueuedAction): Promise<void> {
    await this.store.put(item);
  }

  async getAll(): Promise<QueuedAction[]> {
    const items = await this.store.getAll();
    return items.sort((a, b) => a.timestamp - b.timestamp);
  }

  async remove(id: string): Promise<void> {
    await this.store.delete(id);
  }

  async clear(): Promise<void> {
    await this.store.clear();
  }

  async size(): Promise<number> {
    const items = await this.store.getAll();
    return items.length;
  }
}
