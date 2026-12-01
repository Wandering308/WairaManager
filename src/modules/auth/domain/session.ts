export const ROLES = ["ADMIN", "MEMBER"] as const;
export type Role = (typeof ROLES)[number];

export type SessionPayload = {
  userId: string;
  role: Role;
};

/** A session read back from its token, with the token's issue time (seconds since epoch). */
export type VerifiedSession = SessionPayload & { issuedAt: number };

/**
 * Changing the password signs out every other device: tokens issued before the change stop
 * working. Compared in whole seconds because JWT "iat" has second precision, so the session
 * created right after the change (same second) stays valid.
 */
export function isSessionRevoked(issuedAtSeconds: number, passwordChangedAt: Date | null): boolean {
  if (!passwordChangedAt) return false;
  return issuedAtSeconds < Math.floor(passwordChangedAt.getTime() / 1000);
}

export const SESSION_COOKIE = "wm_session";
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
