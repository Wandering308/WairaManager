import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_DURATION_MS, type SessionPayload, type VerifiedSession } from "../domain/session";
import { getAuthSecret, signSessionToken, verifySessionToken } from "./session-token";

export async function createSession(payload: SessionPayload) {
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  const token = await signSessionToken(payload, getAuthSecret(), expiresAt);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function readSession(): Promise<VerifiedSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token, getAuthSecret());
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
