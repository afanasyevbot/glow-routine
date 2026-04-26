const REQUIRED_VARS = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "ANTHROPIC_API_KEY",
] as const;

type RequiredVar = (typeof REQUIRED_VARS)[number];
type ServerEnv = Record<RequiredVar, string>;

let cached: ServerEnv | null = null;

export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const missing: string[] = [];
  const out = {} as ServerEnv;
  for (const key of REQUIRED_VARS) {
    const value = process.env[key];
    if (!value || value.trim() === "") {
      missing.push(key);
    } else {
      out[key] = value;
    }
  }
  if (missing.length > 0) {
    throw new Error(`Missing required server env vars: ${missing.join(", ")}`);
  }
  cached = out;
  return cached;
}

// Test-only: clear cache so vi.stubEnv changes take effect across tests.
export function __resetServerEnvCache() {
  cached = null;
}
