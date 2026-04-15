import { describe, it, expect, beforeEach } from "vitest";
import { OfflineQueue, type QueuedAction } from "@/lib/offline/queue";

class MockStore {
  private items: Map<string, QueuedAction> = new Map();
  async getAll(): Promise<QueuedAction[]> { return Array.from(this.items.values()); }
  async put(item: QueuedAction): Promise<void> { this.items.set(item.id, item); }
  async delete(id: string): Promise<void> { this.items.delete(id); }
  async clear(): Promise<void> { this.items.clear(); }
}

describe("OfflineQueue", () => {
  let queue: OfflineQueue;
  let store: MockStore;

  beforeEach(() => {
    store = new MockStore();
    queue = new OfflineQueue(store as any);
  });

  it("enqueues an action", async () => {
    await queue.enqueue({ type: "check_in", payload: { itemId: "123", date: "2026-04-10", completed: true } });
    const items = await queue.getAll();
    expect(items).toHaveLength(1);
    expect(items[0].type).toBe("check_in");
  });

  it("dequeues by id", async () => {
    await queue.enqueue({ type: "check_in", payload: { itemId: "123", date: "2026-04-10", completed: true } });
    const items = await queue.getAll();
    await queue.remove(items[0].id);
    expect(await queue.getAll()).toHaveLength(0);
  });

  it("preserves order (FIFO)", async () => {
    await queue.enqueue({ type: "check_in", payload: { itemId: "1", date: "2026-04-10", completed: true } });
    await queue.enqueue({ type: "check_in", payload: { itemId: "2", date: "2026-04-10", completed: true } });
    const items = await queue.getAll();
    expect(items[0].payload.itemId).toBe("1");
    expect(items[1].payload.itemId).toBe("2");
  });

  it("clears all items", async () => {
    await queue.enqueue({ type: "check_in", payload: { itemId: "1", date: "2026-04-10", completed: true } });
    await queue.enqueue({ type: "check_in", payload: { itemId: "2", date: "2026-04-10", completed: true } });
    await queue.clear();
    expect(await queue.getAll()).toHaveLength(0);
  });

  it("enqueueRaw preserves id and timestamp (used to persist retry count)", async () => {
    await queue.enqueue({
      type: "check_in",
      payload: { itemId: "1", date: "2026-04-10", completed: true },
    });
    const [original] = await queue.getAll();
    // Simulate sync failure: mutate retry counter and re-persist
    original.payload._retries = 2;
    await queue.enqueueRaw(original);

    const items = await queue.getAll();
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe(original.id);
    expect(items[0].timestamp).toBe(original.timestamp);
    expect(items[0].payload._retries).toBe(2);
  });
});
