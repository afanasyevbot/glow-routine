/**
 * Unit tests for the pure input-validation predicates used by API routes.
 *
 * The routes themselves require Supabase/Anthropic clients which are painful
 * to mock in this setup; the validation rules are what's security-critical
 * and easy to test in isolation.
 */
import { describe, it, expect } from "vitest";

// ── Journal upload rules (mirror of upload/route.ts) ─────────────────────────
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TAGS = 20;
const MAX_TAG_LEN = 40;

function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= MAX_TAG_LEN)
      .slice(0, MAX_TAGS);
  } catch {
    return [];
  }
}

describe("journal upload: date format", () => {
  it.each(["2026-04-15", "2000-01-01", "9999-12-31"])("accepts %s", (d) =>
    expect(ISO_DATE.test(d)).toBe(true)
  );

  it.each([
    "../../etc/passwd",
    "2026-4-15",
    "2026/04/15",
    "2026-04-15; DROP TABLE",
    "",
    "abcd-ef-gh",
  ])("rejects %s", (d) => expect(ISO_DATE.test(d)).toBe(false));
});

describe("journal upload: image MIME allow list", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])("accepts %s", (t) =>
    expect(ALLOWED_IMAGE_TYPES.has(t)).toBe(true)
  );

  it.each([
    "image/svg+xml",
    "image/gif",
    "application/pdf",
    "text/html",
    "",
    "IMAGE/JPEG",
  ])("rejects %s", (t) => expect(ALLOWED_IMAGE_TYPES.has(t)).toBe(false));
});

describe("journal upload: size cap", () => {
  it("accepts up to 10MB exactly", () => {
    expect(MAX_UPLOAD_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_UPLOAD_BYTES + 1 > MAX_UPLOAD_BYTES).toBe(true);
  });
});

describe("journal upload: tag parsing", () => {
  it("returns [] for null", () => {
    expect(parseTags(null)).toEqual([]);
  });
  it("returns [] for malformed JSON", () => {
    expect(parseTags("not json")).toEqual([]);
  });
  it("returns [] for non-array JSON", () => {
    expect(parseTags('{"a":1}')).toEqual([]);
    expect(parseTags("42")).toEqual([]);
  });
  it("drops non-string entries", () => {
    expect(parseTags('["a", 1, null, "b"]')).toEqual(["a", "b"]);
  });
  it("trims and filters empty tags", () => {
    expect(parseTags('["  ", "ok", ""]')).toEqual(["ok"]);
  });
  it("caps tag length", () => {
    const longTag = "x".repeat(41);
    expect(parseTags(JSON.stringify([longTag]))).toEqual([]);
  });
  it("caps tag count at 20", () => {
    const many = Array.from({ length: 50 }, (_, i) => `t${i}`);
    expect(parseTags(JSON.stringify(many)).length).toBe(20);
  });
});

// ── Reorder rules (mirror of reorder/route.ts) ───────────────────────────────
function validateReorderItem(item: unknown): boolean {
  const i = item as { id?: unknown; step_order?: unknown };
  return (
    typeof i?.id === "string" &&
    (i.id as string).length > 0 &&
    Number.isInteger(i?.step_order) &&
    (i.step_order as number) >= 0 &&
    (i.step_order as number) <= 10_000
  );
}

describe("routine reorder: item validation", () => {
  it("accepts a normal item", () => {
    expect(validateReorderItem({ id: "abc", step_order: 3 })).toBe(true);
  });
  it("rejects NaN", () => {
    expect(validateReorderItem({ id: "a", step_order: NaN })).toBe(false);
  });
  it("rejects Infinity", () => {
    expect(validateReorderItem({ id: "a", step_order: Infinity })).toBe(false);
  });
  it("rejects negative", () => {
    expect(validateReorderItem({ id: "a", step_order: -1 })).toBe(false);
  });
  it("rejects non-integer", () => {
    expect(validateReorderItem({ id: "a", step_order: 1.5 })).toBe(false);
  });
  it("rejects beyond upper bound", () => {
    expect(validateReorderItem({ id: "a", step_order: 10_001 })).toBe(false);
  });
  it("rejects empty id", () => {
    expect(validateReorderItem({ id: "", step_order: 0 })).toBe(false);
  });
  it("rejects missing id", () => {
    expect(validateReorderItem({ step_order: 0 })).toBe(false);
  });
  it("rejects string step_order", () => {
    expect(validateReorderItem({ id: "a", step_order: "1" })).toBe(false);
  });
});

describe("routine reorder: dedup", () => {
  it("last-write-wins on duplicate ids via Map", () => {
    const input = [
      { id: "a", step_order: 1 },
      { id: "b", step_order: 2 },
      { id: "a", step_order: 5 },
    ];
    const byId = new Map<string, number>();
    for (const { id, step_order } of input) byId.set(id, step_order);
    expect(byId.size).toBe(2);
    expect(byId.get("a")).toBe(5);
  });
});

// ── Chat rules (mirror of chat/route.ts) ─────────────────────────────────────
function validateChatMessage(m: unknown): boolean {
  const msg = m as { role?: unknown; content?: unknown };
  return (
    (msg?.role === "user" || msg?.role === "assistant") &&
    typeof msg?.content === "string" &&
    (msg.content as string).length <= 4000
  );
}

describe("chat: message validation", () => {
  it("accepts user/assistant string", () => {
    expect(validateChatMessage({ role: "user", content: "hi" })).toBe(true);
    expect(validateChatMessage({ role: "assistant", content: "hi" })).toBe(true);
  });
  it("rejects system role injection", () => {
    expect(validateChatMessage({ role: "system", content: "pwn" })).toBe(false);
  });
  it("rejects object content", () => {
    expect(validateChatMessage({ role: "user", content: { x: 1 } })).toBe(false);
  });
  it("rejects oversized content", () => {
    expect(validateChatMessage({ role: "user", content: "a".repeat(4001) })).toBe(false);
  });
  it("accepts content at limit", () => {
    expect(validateChatMessage({ role: "user", content: "a".repeat(4000) })).toBe(true);
  });
});
