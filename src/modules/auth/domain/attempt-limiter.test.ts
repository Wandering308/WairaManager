import { describe, expect, it } from "vitest";
import { AttemptLimiter } from "./attempt-limiter";

const MIN = 60_000;

function setup() {
  let now = 0;
  const limiter = new AttemptLimiter({ maxFailures: 3, windowMs: 15 * MIN, lockMs: 15 * MIN, now: () => now });
  return { limiter, advance: (ms: number) => (now += ms) };
}

describe("AttemptLimiter", () => {
  it("allows attempts while under the failure limit", () => {
    const { limiter } = setup();
    limiter.registerFailure("a");
    limiter.registerFailure("a");
    expect(limiter.check("a")).toEqual({ allowed: true });
  });

  it("locks the key after reaching the limit and reports when to retry", () => {
    const { limiter, advance } = setup();
    for (let i = 0; i < 3; i++) limiter.registerFailure("a");
    advance(5 * MIN);
    expect(limiter.check("a")).toEqual({ allowed: false, retryAfterMs: 10 * MIN });
  });

  it("unlocks once the lock time has passed", () => {
    const { limiter, advance } = setup();
    for (let i = 0; i < 3; i++) limiter.registerFailure("a");
    advance(15 * MIN);
    expect(limiter.check("a")).toEqual({ allowed: true });
  });

  it("forgets failures older than the window", () => {
    const { limiter, advance } = setup();
    limiter.registerFailure("a");
    limiter.registerFailure("a");
    advance(16 * MIN);
    limiter.registerFailure("a");
    expect(limiter.check("a")).toEqual({ allowed: true });
  });

  it("clears the key after a successful login", () => {
    const { limiter } = setup();
    limiter.registerFailure("a");
    limiter.registerFailure("a");
    limiter.reset("a");
    limiter.registerFailure("a");
    limiter.registerFailure("a");
    expect(limiter.check("a")).toEqual({ allowed: true });
  });

  it("keeps keys independent", () => {
    const { limiter } = setup();
    for (let i = 0; i < 3; i++) limiter.registerFailure("a");
    expect(limiter.check("b")).toEqual({ allowed: true });
  });
});
