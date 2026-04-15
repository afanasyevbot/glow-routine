import { describe, it, expect, vi } from "vitest";
import { stripExifViaCanvas, validateImageFile } from "@/lib/image-utils";

describe("validateImageFile", () => {
  it("accepts jpeg", () => {
    const file = new File(["data"], "photo.jpg", { type: "image/jpeg" });
    expect(validateImageFile(file).valid).toBe(true);
  });

  it("accepts png", () => {
    const file = new File(["data"], "photo.png", { type: "image/png" });
    expect(validateImageFile(file).valid).toBe(true);
  });

  it("rejects non-image files", () => {
    const file = new File(["data"], "doc.pdf", { type: "application/pdf" });
    const result = validateImageFile(file);
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.error).toContain("image");
  });

  it("rejects files over 10MB", () => {
    const bigData = new Uint8Array(11 * 1024 * 1024);
    const file = new File([bigData], "huge.jpg", { type: "image/jpeg" });
    const result = validateImageFile(file);
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.error).toContain("10MB");
  });
});

// Note: stripExifViaCanvas and compressImage rely on Canvas API
// which is not available in jsdom. These are tested via E2E (Playwright).
// We test the validation logic here which is the security boundary.
