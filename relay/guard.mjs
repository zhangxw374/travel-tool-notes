import { isIP } from 'node:net';

export function parseHostAllowlist(value, defaults = []) {
  const source = value === undefined ? defaults.join(',') : String(value);
  return new Set(source.split(',').map((item) => item.trim().toLowerCase()).filter(Boolean));
}

export function parseOriginAllowlist(value, defaults = []) {
  const source = value === undefined ? defaults.join(',') : String(value);
  const origins = new Set();
  for (const raw of source.split(',')) {
    const item = raw.trim();
    if (!item) continue;
    try {
      const parsed = new URL(item);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
      origins.add(parsed.origin);
    } catch {
      /* Ignore malformed allowlist entries instead of opening CORS. */
    }
  }
  return origins;
}

export function isAllowedRelayHost(rawHost, allowlist, remoteAddress = '') {
  const host = String(rawHost || '').trim().toLowerCase();
  if (!host || /[\s/]/.test(host)) return false;
  const remote = String(remoteAddress || '').toLowerCase();
  const loopback = /^(?:127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(remote);
  if (loopback && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)) return true;
  const hostname = host.replace(/:\d+$/, '').replace(/\.$/, '');
  return allowlist.has(host) || allowlist.has(hostname);
}

export function parseTrustProxyHops(value) {
  const text = String(value ?? '').trim().toLowerCase();
  if (!text || text === '0' || text === 'false' || text === 'no' || text === 'off') return 0;
  if (text === 'true' || text === 'yes' || text === 'on') return 1;
  if (!/^\d+$/.test(text)) return 0;
  const hops = Number(text);
  return Number.isSafeInteger(hops) && hops > 0 ? hops : 0;
}

export function clientAddress(headers, remoteAddress = '', { trustProxy = 0 } = {}) {
  const remote = String(remoteAddress || '') || 'unknown';
  const hops = Number.isSafeInteger(trustProxy) && trustProxy > 0 ? trustProxy : 0;
  if (!hops) return remote;
  const forwarded = String(headers?.['x-forwarded-for'] || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (!forwarded.length) return remote;
  // Read from the trusted edge inwards. Earlier entries may be supplied by the
  // caller; only the address appended by the nearest trusted proxy is safe.
  const candidate = forwarded[Math.max(0, forwarded.length - hops)];
  return candidate && isIP(candidate) ? candidate : remote;
}

export function createRateLimiter({ limit, windowMs, maxEntries = 10000 }) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('limit must be a positive integer');
  if (!Number.isFinite(windowMs) || windowMs < 1) throw new Error('windowMs must be positive');
  const buckets = new Map();
  const prune = (now) => {
    for (const [key, bucket] of buckets) {
      if (now >= bucket.resetAt) buckets.delete(key);
    }
    while (buckets.size > maxEntries) {
      const oldest = buckets.keys().next().value;
      if (oldest === undefined) break;
      buckets.delete(oldest);
    }
  };
  return {
    limit,
    windowMs,
    take(key, now = Date.now()) {
      let bucket = buckets.get(key);
      if (!bucket || now >= bucket.resetAt) {
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(key, bucket);
      }
      if (buckets.size > maxEntries) prune(now);
      bucket.count += 1;
      if (bucket.count > limit) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
        };
      }
      return {
        allowed: true,
        remaining: limit - bucket.count,
        retryAfterSeconds: 0,
      };
    },
    size() {
      return buckets.size;
    },
  };
}
