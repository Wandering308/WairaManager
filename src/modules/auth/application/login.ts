import { loginSchema } from "../domain/credentials";
import type { Role } from "../domain/session";

export type UserRecord = {
  id: string;
  email: string;
  name: string;
  role: Role;
  active: boolean;
  passwordHash: string;
};

export type LoginDeps = {
  findUserByEmail(email: string): Promise<UserRecord | null>;
  /** With a null hash it must still spend the same time and return false. */
  verifyPassword(plain: string, hash: string | null): Promise<boolean>;
};

export type AuthenticatedUser = Pick<UserRecord, "id" | "name" | "role">;

export type LoginResult =
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; error: "INVALID_INPUT" | "INVALID_CREDENTIALS" };

export async function login(input: unknown, deps: LoginDeps): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const user = await deps.findUserByEmail(parsed.data.email);
  // Always run the (slow) password check so response time doesn't reveal which emails exist.
  const valid = await deps.verifyPassword(parsed.data.password, user?.passwordHash ?? null);
  // Same error for unknown email, wrong password or inactive user: no account enumeration.
  if (!user || !user.active || !valid) return { ok: false, error: "INVALID_CREDENTIALS" };

  return { ok: true, user: { id: user.id, name: user.name, role: user.role } };
}
