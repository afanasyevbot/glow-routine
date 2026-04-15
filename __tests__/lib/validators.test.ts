import { describe, it, expect } from "vitest";
import {
  sanitizeText,
  validateRoutineItem,
  validateCategory,
  validateTab,
} from "@/lib/validators";

describe("sanitizeText", () => {
  it("trims whitespace", () => {
    expect(sanitizeText("  hello  ")).toBe("hello");
  });

  it("strips HTML tags", () => {
    expect(sanitizeText('<script>alert("xss")</script>Cleanser')).toBe("Cleanser");
  });

  it("truncates to max length", () => {
    expect(sanitizeText("a".repeat(100), 60)).toBe("a".repeat(60));
  });

  it("returns empty string for null/undefined", () => {
    expect(sanitizeText(null as unknown as string)).toBe("");
    expect(sanitizeText(undefined as unknown as string)).toBe("");
  });
});

describe("validateRoutineItem", () => {
  const valid = { name: "Cleanser", category: "cleanser", tab: "am", dose: "1 pump", note: "" };

  it("accepts valid input", () => {
    const result = validateRoutineItem(valid);
    expect(result.success).toBe(true);
  });

  it("rejects empty name", () => {
    const result = validateRoutineItem({ ...valid, name: "" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toContain("name");
  });

  it("rejects name over 60 chars", () => {
    const result = validateRoutineItem({ ...valid, name: "a".repeat(61) });
    expect(result.success).toBe(false);
  });

  it("rejects invalid category", () => {
    const result = validateRoutineItem({ ...valid, category: "invalid" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid tab", () => {
    const result = validateRoutineItem({ ...valid, tab: "invalid" });
    expect(result.success).toBe(false);
  });

  it("sanitizes name input", () => {
    const result = validateRoutineItem({ ...valid, name: '  <b>Cleanser</b>  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Cleanser");
    }
  });
});

describe("validateCategory", () => {
  it("accepts valid categories", () => {
    expect(validateCategory("cleanser")).toBe(true);
    expect(validateCategory("vitamin")).toBe(true);
  });
  it("rejects invalid categories", () => {
    expect(validateCategory("invalid")).toBe(false);
    expect(validateCategory("")).toBe(false);
  });
});

describe("validateTab", () => {
  it("accepts valid tabs", () => {
    expect(validateTab("am")).toBe(true);
    expect(validateTab("supp-pm")).toBe(true);
  });
  it("rejects invalid tabs", () => {
    expect(validateTab("morning")).toBe(false);
  });
});
