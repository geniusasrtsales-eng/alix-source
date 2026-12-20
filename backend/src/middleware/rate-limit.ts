import type { Context, Next } from 'hono';

/**
 * Lightweight per-user sliding-window limiter for mutation endpoints.
 *
 * The in-memory map is per Worker isolate, which is sufficient for abuse
 * damping; the Durable Object `RateLimiter` binding remains available for
 * strictly global limits. Keyed by authenticated user, never by client input.
 */
const buckets = new Map<string, number[]>();

export function rateLimit(options: { name: string; limit: number; windowMs: number }) {
  return async (c: Context, next: Next) => {
    const user = c.get('user' as never) as { id?: string } | undefined;
    const key = `${options.name}:${user?.id ?? c.req.header('cf-connecting-ip') ?? 'anon'}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const hits = (buckets.get(key) ?? []).filter((time) => time > cutoff);

    if (hits.length >= options.limit) {
      const retryAfter = Math.ceil((hits[0] + options.windowMs - now) / 1000);
      c.header('Retry-After', String(Math.max(1, retryAfter)));
      return c.json({ success: false, error: 'Too many requests. Please slow down.' }, 429);
    }

    hits.push(now);
    buckets.set(key, hits);
    // Opportunistic cleanup so the map cannot grow without bound.
    if (buckets.size > 5_000) {
      for (const [bucketKey, times] of buckets) {
        if (times.every((time) => time <= cutoff)) buckets.delete(bucketKey);
      }
    }

    await next();
  };
}
