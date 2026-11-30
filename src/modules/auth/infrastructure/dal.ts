import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { findActiveUserById } from "@/modules/users/infrastructure/user-repository";
import { readSession } from "./session-cookie";

export type CurrentUser = { id: string; name: string; email: string; role: "ADMIN" | "MEMBER" };

/**
 * Data Access Layer: the single place that turns the session cookie into a user.
 * Re-checks the database so a deactivated user loses access immediately.
 * Must be called inside a <Suspense> boundary (it reads cookies).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  if (!session) return null;
  return findActiveUserById(session.userId);
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
