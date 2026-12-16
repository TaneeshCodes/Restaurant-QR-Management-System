const globalForRateLimit = globalThis as unknown as {
  __qrRateLimits?: Map<string, number[]>;
};

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  if (!globalForRateLimit.__qrRateLimits) {
    globalForRateLimit.__qrRateLimits = new Map();
  }
  const store = globalForRateLimit.__qrRateLimits;
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (store.get(key) ?? []).filter((ts) => ts > cutoff);

  if (timestamps.length >= maxRequests) {
    store.set(key, timestamps);
    return false;
  }

  timestamps.push(now);
  store.set(key, timestamps);
  return true;
}
