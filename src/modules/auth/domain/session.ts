export const ROLES = ["ADMIN", "MEMBER"] as const;
export type Role = (typeof ROLES)[number];

export type SessionPayload = {
  userId: string;
  role: Role;
};

export const SESSION_COOKIE = "wm_session";
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
