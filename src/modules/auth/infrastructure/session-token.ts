import { jwtVerify, SignJWT } from "jose";
import { ROLES, type SessionPayload, type VerifiedSession } from "../domain/session";

const encode = (secret: string) => new TextEncoder().encode(secret);

export async function signSessionToken(payload: SessionPayload, secret: string, expiresAt: Date): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(encode(secret));
}

export async function verifySessionToken(token: string, secret: string): Promise<VerifiedSession | null> {
  try {
    const { payload } = await jwtVerify(token, encode(secret), { algorithms: ["HS256"] });
    const role = payload.role;
    if (!payload.sub || typeof payload.iat !== "number") return null;
    if (typeof role !== "string" || !ROLES.includes(role as SessionPayload["role"])) return null;
    return { userId: payload.sub, role: role as SessionPayload["role"], issuedAt: payload.iat };
  } catch {
    return null;
  }
}

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be set and at least 32 characters long");
  return secret;
}
