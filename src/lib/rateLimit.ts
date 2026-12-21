import { createHash } from "crypto";

/**
 * Fixed-window throttle keyed by client IP.
 *
 * State lives in the process, so it is per-instance: it bounds casual and
 * scripted guessing on a single deployment, but a scaled or serverless host
 * would need shared storage (Redis, or a database counter) to enforce one
 * global budget.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_TRACKED_KEYS = 10_000;

export function consumeRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    // Opportunistic cleanup so a long-lived process cannot grow without bound.
    if (buckets.size >= MAX_TRACKED_KEYS) {
      for (const [k, b] of buckets) {
        if (b.resetAt <= now) buckets.delete(k);
      }
      if (buckets.size >= MAX_TRACKED_KEYS) buckets.clear();
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Best-effort client identity. Behind a proxy the first X-Forwarded-For entry
 * is the client; `x-real-ip` covers direct access. Not tamper-proof — treat it
 * as a deterrent, not an access-control decision.
 *
 * When no header identifies the caller, the key deliberately is NOT a shared
 * literal. Every unidentified visitor landing in one bucket would mean a single
 * scripted client locks out the entire store, turning the throttle into an
 * outage — the worse failure mode. Instead the request is fingerprinted from
 * attributes a browser sends consistently and a script usually does not bother
 * to vary. That is weaker than an IP: an attacker who rotates the fingerprint
 * gets a fresh budget, and two genuinely identical clients share one bucket.
 * Both are acceptable against guessing an order reference, and both beat
 * self-inflicted lockout when a deployment changes its proxy headers.
 */
export function getClientKey(request: Request, suffix = "default"): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  const ip = first || request.headers.get("x-real-ip");
  if (ip) return `${suffix}:${ip}`;

  const fingerprint = [
    request.headers.get("user-agent") ?? "",
    request.headers.get("accept-language") ?? "",
    request.headers.get("sec-ch-ua-platform") ?? "",
  ].join("|");
  const digest = createHash("sha256").update(fingerprint).digest("base64url").slice(0, 16);
  return `${suffix}:fp:${digest}`;
}