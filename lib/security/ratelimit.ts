/**
 * Fixed-window in-memory rate limiter.
 * NOTE: state is per server instance. On serverless this is best-effort protection against
 * bursts; use a shared store (e.g. Upstash Redis) for hard guarantees at scale.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()) {
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true as const, remaining: limit - 1, resetAt: now + windowMs };
  }
  b.count++;
  return { ok: b.count <= limit, remaining: Math.max(0, limit - b.count), resetAt: b.resetAt };
}

export function clientKey(req: Request, userId?: string | null): string {
  if (userId) return `u:${userId}`;
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `ip:${fwd || req.headers.get("x-real-ip") || "unknown"}`;
}

export function tooMany(resetAt: number) {
  return Response.json({ error: "Too many requests. Please slow down." }, { status: 429, headers: { "retry-after": String(Math.ceil((resetAt - Date.now()) / 1000)) } });
}
