/**
 * Simple in-memory fixed-window rate limiter.
 * Suitable for the single-node deployment of this store; swap for Redis in a
 * horizontally-scaled production environment.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

function cleanup() {
  const now = Date.now();
  if (buckets.size < 2000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt < now) buckets.delete(key);
  }
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: boolean; retryAfterSec: number } {
  cleanup();
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { ok: true, retryAfterSec: 0 };
}

export const RATE_LIMITS = {
  login: { limit: 5, windowMs: 10 * 60 * 1000 }, // 5 attempts / 10 min
  register: { limit: 3, windowMs: 60 * 60 * 1000 }, // 3 accounts / hour / IP
  contact: { limit: 5, windowMs: 60 * 60 * 1000 }, // 5 requests / hour / IP
  inquiry: { limit: 10, windowMs: 60 * 60 * 1000 },
  changePassword: { limit: 5, windowMs: 10 * 60 * 1000 },
  profile: { limit: 10, windowMs: 60 * 60 * 1000 },
  support: { limit: 30, windowMs: 10 * 60 * 1000 }, // 30 chat messages / 10 min / user
  supportAdminReply: { limit: 120, windowMs: 10 * 60 * 1000 },
} as const;
