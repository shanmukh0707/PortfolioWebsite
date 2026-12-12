/**
 * Small in-memory rate limiter for auth attempts.
 * On serverless hosts each instance keeps its own counters, so this is a first line of defence,
 * not the only one: Supabase Auth enforces its own per-IP limits on sign-in and MFA verification.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, max: number, windowMs: number): { allowed: boolean; retryInSec: number } {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryInSec: 0 };
  }
  b.count += 1;
  if (b.count > max) return { allowed: false, retryInSec: Math.ceil((b.resetAt - now) / 1000) };
  return { allowed: true, retryInSec: 0 };
}

// Keep the map from growing forever on long-lived servers.
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  }, 60_000).unref?.();
}
