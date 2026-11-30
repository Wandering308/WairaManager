import "server-only";
import { headers } from "next/headers";
import { AttemptLimiter, type LimitCheck } from "../domain/attempt-limiter";

const MINUTE = 60_000;

type Limiters = { byEmail: AttemptLimiter; byIp: AttemptLimiter };

// One instance per server process; kept on globalThis so dev hot reload doesn't wipe it.
const globalForLimiter = globalThis as unknown as { loginLimiters?: Limiters };

const limiters: Limiters = (globalForLimiter.loginLimiters ??= {
  // Protects each account against password guessing
  byEmail: new AttemptLimiter({ maxFailures: 5, windowMs: 15 * MINUTE, lockMs: 15 * MINUTE }),
  // Protects against one client spraying many accounts
  byIp: new AttemptLimiter({ maxFailures: 20, windowMs: 15 * MINUTE, lockMs: 30 * MINUTE }),
});

async function clientIp(): Promise<string> {
  const h = await headers();
  // Set by the reverse proxy (Traefik/Caddy) on the VPS
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

const normalizeEmail = (email: unknown) => String(email ?? "").trim().toLowerCase();

export async function checkLoginAllowed(email: unknown): Promise<LimitCheck> {
  const ip = await clientIp();
  const byIp = limiters.byIp.check(ip);
  if (!byIp.allowed) return byIp;
  return limiters.byEmail.check(normalizeEmail(email));
}

export async function registerLoginFailure(email: unknown) {
  limiters.byEmail.registerFailure(normalizeEmail(email));
  limiters.byIp.registerFailure(await clientIp());
}

export function registerLoginSuccess(email: unknown) {
  // Only the account is cleared; the IP counter keeps its history on purpose.
  limiters.byEmail.reset(normalizeEmail(email));
}
