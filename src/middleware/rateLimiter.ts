interface Attempt {
  count: number;
  resetAt: number;
}

export class RateLimiter {
  private readonly attempts = new Map<string, Attempt>();

  constructor(
    private readonly maxAttempts: number,
    private readonly windowMs: number,
  ) {
    const timer = setInterval(() => this.prune(), 60 * 60 * 1000);
    if (timer.unref) timer.unref();
  }

  check(key: string): { allowed: boolean; retryAfterSec: number } {
    if (process.env.DISABLE_RATE_LIMIT === 'true') {
      return { allowed: true, retryAfterSec: 0 };
    }
    const now = Date.now();
    let rec = this.attempts.get(key);

    if (!rec || now > rec.resetAt) {
      this.attempts.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }

    rec.count++;

    if (rec.count > this.maxAttempts) {
      return { allowed: false, retryAfterSec: Math.ceil((rec.resetAt - now) / 1000) };
    }

    return { allowed: true, retryAfterSec: 0 };
  }

  reset(): void {
    this.attempts.clear();
  }

  private prune(): void {
    const now = Date.now();
    for (const [key, rec] of this.attempts.entries()) {
      if (now > rec.resetAt) this.attempts.delete(key);
    }
  }
}
