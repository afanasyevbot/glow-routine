import { describe, it, expect, vi, beforeEach } from "vitest";

describe("isAdminEmail", () => {
  beforeEach(() => { vi.unstubAllEnvs(); });
  it("returns true for an allowlisted email (case-insensitive)", async () => {
    vi.stubEnv("ADMIN_EMAILS", "afanasyev27@live.com,other@example.com");
    const { isAdminEmail } = await import("@/lib/admin/is-admin");
    expect(isAdminEmail("AFANASYEV27@live.com")).toBe(true);
  });
  it("returns false for a non-allowlisted email", async () => {
    vi.stubEnv("ADMIN_EMAILS", "afanasyev27@live.com");
    const { isAdminEmail } = await import("@/lib/admin/is-admin");
    expect(isAdminEmail("someone@else.com")).toBe(false);
  });
  it("returns false when ADMIN_EMAILS is unset", async () => {
    vi.stubEnv("ADMIN_EMAILS", "");
    const { isAdminEmail } = await import("@/lib/admin/is-admin");
    expect(isAdminEmail("afanasyev27@live.com")).toBe(false);
  });
  it("returns false for null/undefined email", async () => {
    vi.stubEnv("ADMIN_EMAILS", "afanasyev27@live.com");
    const { isAdminEmail } = await import("@/lib/admin/is-admin");
    expect(isAdminEmail(null)).toBe(false);
    expect(isAdminEmail(undefined)).toBe(false);
  });
});
