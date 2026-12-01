import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { findActiveUserById } from "@/modules/users/infrastructure/user-repository";
import { isSessionRevoked } from "../domain/session";
import { readSession } from "./session-cookie";

export type CurrentUser = { id: string; name: string; email: string; role: "ADMIN" | "MEMBER" };

/**
 * Where to send someone whose cookie is valid but who may no longer be let in (deactivated,
 * or signed out by a password change). It clears the cookie first: sending them straight to
 * /login would bounce back here, because the proxy still sees a valid token.
 */
export const SESSION_EXPIRED_PATH = "/api/auth/expired";

/**
 * Data Access Layer: the single place that turns the session cookie into a user.
 * Re-checks the database so a deactivated user, or a session older than the last password
 * change, loses access immediately. Must be called inside a <Suspense> boundary (reads cookies).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  if (!session) return null;
  const user = await findActiveUserById(session.userId);
  if (!user || isSessionRevoked(session.issuedAt, user.passwordChangedAt)) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(SESSION_EXPIRED_PATH);
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
