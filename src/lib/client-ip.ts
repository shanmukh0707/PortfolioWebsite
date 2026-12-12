/**
 * Which address a request came from, for rate limiting only.
 * On Cloudflare the edge sets CF-Connecting-IP itself, so a client can't forge it. X-Forwarded-For can be forged
 * (its first entry is whatever the client sent), so outside development it is never trusted: without
 * CF-Connecting-IP every request shares one "unknown" bucket, which is stricter, never looser.
 */
export function ipFromHeaders(h: Headers, dev = process.env.NODE_ENV !== "production"): string {
  const edge = h.get("cf-connecting-ip")?.trim();
  if (edge) return edge;
  if (dev) return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown";
  return "unknown";
}
