import { describe, it, expect, vi, beforeEach } from "vitest";

describe("serverEnv", () => {
  beforeEach(async () => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("returns values when all required vars are set", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "svc-key");
    vi.stubEnv("ANTHROPIC_API_KEY", "anth-key");
    const { serverEnv } = await import("@/lib/env");
    const env = serverEnv();
    expect(env.SUPABASE_SERVICE_ROLE_KEY).toBe("svc-key");
    expect(env.ANTHROPIC_API_KEY).toBe("anth-key");
  });

  it("throws listing every missing var", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const { serverEnv } = await import("@/lib/env");
    expect(() => serverEnv()).toThrow(/SUPABASE_SERVICE_ROLE_KEY.*ANTHROPIC_API_KEY/);
  });

  it("names the single missing var", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "svc-key");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const { serverEnv } = await import("@/lib/env");
    expect(() => serverEnv()).toThrow(/ANTHROPIC_API_KEY/);
  });

  it("rejects whitespace-only values", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "   ");
    vi.stubEnv("ANTHROPIC_API_KEY", "anth");
    const { serverEnv } = await import("@/lib/env");
    expect(() => serverEnv()).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });
});
