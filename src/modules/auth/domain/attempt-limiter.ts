export type LimiterOptions = {
  maxFailures: number;
  windowMs: number;
  lockMs: number;
  now?: () => number;
};

export type LimitCheck = { allowed: true } | { allowed: false; retryAfterMs: number };

type Entry = { failures: number[]; lockedUntil: number };

/**
 * Locks a key (email or IP) after too many failed logins inside a sliding window.
 * Pure and in-memory: fine for a single app instance. Swap for Redis if we ever scale out.
 */
export class AttemptLimiter {
  private readonly entries = new Map<string, Entry>();
  private readonly now: () => number;

  constructor(private readonly options: LimiterOptions) {
    this.now = options.now ?? Date.now;
  }

  check(key: string): LimitCheck {
    const entry = this.entries.get(key);
    if (!entry) return { allowed: true };

    const now = this.now();
    if (entry.lockedUntil > now) return { allowed: false, retryAfterMs: entry.lockedUntil - now };

    entry.failures = this.recent(entry.failures, now);
    if (entry.failures.length === 0) this.entries.delete(key);
    return { allowed: true };
  }

  registerFailure(key: string): void {
    const now = this.now();
    const entry = this.entries.get(key) ?? { failures: [], lockedUntil: 0 };
    entry.failures = [...this.recent(entry.failures, now), now];

    if (entry.failures.length >= this.options.maxFailures) {
      entry.lockedUntil = now + this.options.lockMs;
      entry.failures = [];
    }
    this.entries.set(key, entry);
  }

  reset(key: string): void {
    this.entries.delete(key);
  }

  private recent(failures: number[], now: number): number[] {
    return failures.filter((at) => now - at < this.options.windowMs);
  }
}
