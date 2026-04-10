import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Rate limiter for API routes.
 * Protects auth and upload endpoints from abuse.
 *
 * Falls back to no-op if Upstash env vars not configured (dev mode).
 * In production, set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
 */
let ratelimit: Ratelimit | null = null;

function getRateLimiter() {
  if (ratelimit) return ratelimit;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    // Dev mode: no rate limiting
    return null;
  }

  ratelimit = new Ratelimit({
    redis: new Redis({ url, token }),
    limiter: Ratelimit.slidingWindow(10, "60 s"), // 10 requests per minute
    analytics: true,
  });

  return ratelimit;
}

/**
 * Check rate limit for a given identifier (usually IP or user ID).
 * Returns { success: true } if allowed, or { success: false, ... } if blocked.
 */
export async function checkRateLimit(identifier: string): Promise<{ success: boolean; remaining?: number }> {
  const limiter = getRateLimiter();
  if (!limiter) return { success: true }; // No-op in dev

  const result = await limiter.limit(identifier);
  return { success: result.success, remaining: result.remaining };
}
