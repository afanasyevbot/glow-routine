/**
 * Security-focused edge-case tests.
 *
 * Covers malformed, oversized, and malicious inputs for the validators
 * that guard the public API boundaries (routine items, image upload).
 */
import { describe, it, expect } from "vitest";
import {
  sanitizeText,
  validateRoutineItem,
  validateCategory,
  validateTab,
} from "@/lib/validators";
import { validateImageFile } from "@/lib/image-utils";

const baseItem = {
  name: "Cleanser",
  category: "cleanser",
  tab: "am",
  dose: "1 pump",
  note: "",
};

describe("security: routine item input", () => {
  it("strips <script> payloads even with attributes", () => {
    const out = sanitizeText('<script src="x.js">alert(1)</script>hi');
    expect(out).toBe("hi");
    expect(out).not.toContain("<");
  });

  it("strips inline event handlers embedded in tags", () => {
    const out = sanitizeText('<img src=x onerror="alert(1)">ok');
    expect(out).toBe("ok");
  });

  it("rejects name that is only whitespace", () => {
    const r = validateRoutineItem({ ...baseItem, name: "   \t  " });
    expect(r.success).toBe(false);
  });

  it("rejects name that is only HTML (sanitizes to empty)", () => {
    const r = validateRoutineItem({ ...baseItem, name: "<script></script>" });
    expect(r.success).toBe(false);
  });

  it("rejects name exactly 1 over the 60-char limit", () => {
    const r = validateRoutineItem({ ...baseItem, name: "a".repeat(61) });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error).toMatch(/60/);
  });

  it("truncates long dose/note fields rather than rejecting", () => {
    const r = validateRoutineItem({
      ...baseItem,
      dose: "x".repeat(500),
      note: "y".repeat(500),
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.dose.length).toBeLessThanOrEqual(60);
      expect(r.data.note.length).toBeLessThanOrEqual(80);
    }
  });

  it("rejects SQL-injection-shaped category (not an allow-listed key)", () => {
    const r = validateRoutineItem({
      ...baseItem,
      category: "cleanser'; DROP TABLE routine_items;--",
    });
    expect(r.success).toBe(false);
  });

  it("rejects prototype-pollution category key", () => {
    expect(validateCategory("__proto__")).toBe(false);
    expect(validateCategory("constructor")).toBe(false);
    expect(validateCategory("toString")).toBe(false);
  });

  it("rejects prototype-pollution tab key", () => {
    expect(validateTab("__proto__")).toBe(false);
    expect(validateTab("constructor")).toBe(false);
  });

  it("rejects case-variant categories (case-sensitive allow list)", () => {
    expect(validateCategory("Cleanser")).toBe(false);
    expect(validateCategory("CLEANSER")).toBe(false);
  });

  it("handles unicode/emoji name within limit", () => {
    const r = validateRoutineItem({ ...baseItem, name: "🌿 Toner" });
    expect(r.success).toBe(true);
  });

  it("strips style tags that try to sneak in CSS payloads", () => {
    const out = sanitizeText("<style>body{background:url(x)}</style>label");
    expect(out).toBe("label");
  });
});

describe("security: image upload validation", () => {
  it("rejects text/plain posing as an image by filename", () => {
    const f = new File(["hello"], "photo.jpg", { type: "text/plain" });
    const r = validateImageFile(f);
    expect(r.valid).toBe(false);
  });

  it("rejects SVG (script-carrier, not in allow list)", () => {
    const f = new File(["<svg/>"], "x.svg", { type: "image/svg+xml" });
    const r = validateImageFile(f);
    expect(r.valid).toBe(false);
  });

  it("rejects GIF (not in allow list)", () => {
    const f = new File(["data"], "x.gif", { type: "image/gif" });
    expect(validateImageFile(f).valid).toBe(false);
  });

  it("rejects empty MIME type", () => {
    const f = new File(["data"], "x", { type: "" });
    expect(validateImageFile(f).valid).toBe(false);
  });

  it("rejects files exactly at 10MB + 1 byte", () => {
    const data = new Uint8Array(10 * 1024 * 1024 + 1);
    const f = new File([data], "huge.jpg", { type: "image/jpeg" });
    expect(validateImageFile(f).valid).toBe(false);
  });
});
