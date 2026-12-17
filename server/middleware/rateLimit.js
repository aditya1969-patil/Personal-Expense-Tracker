// Simple in-memory fixed-window rate limiter (single-instance app; no extra dep).
// Keyed by IP + route name so limits are independent per endpoint.
export const createRateLimiter = ({ windowMs, max, message }) => {
  const hits = new Map(); // key -> { count, resetAt }
  const limiter = (req, res, next) => {
    const now = Date.now();
    const key = `${req.ip || req.socket?.remoteAddress || "unknown"}:${req.baseUrl}${req.path}`;
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message: message || "Too many attempts. Please try again later.",
      });
    }
    // Opportunistic cleanup so the map does not grow forever.
    if (hits.size > 10000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    next();
  };
  limiter.reset = () => hits.clear();
  return limiter;
};
