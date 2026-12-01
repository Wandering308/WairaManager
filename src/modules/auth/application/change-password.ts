import { z } from "zod";

export type ChangePasswordDeps = {
  findPasswordHash(userId: string): Promise<string | null>;
  /** With a null hash it must still spend the same time and return false. */
  verifyPassword(plain: string, hash: string | null): Promise<boolean>;
  hashPassword(plain: string): Promise<string>;
  /** Saves the hash and stamps passwordChangedAt, which signs out every other session. */
  updatePassword(userId: string, passwordHash: string): Promise<void>;
};

export type ChangePasswordError = "INVALID_INPUT" | "TOO_SHORT" | "MISMATCH" | "SAME_PASSWORD" | "WRONG_PASSWORD";

const inputSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().max(128),
  confirmPassword: z.string().max(128),
});

export const MIN_PASSWORD_LENGTH = 8;

export async function changePassword(
  input: unknown,
  userId: string,
  deps: ChangePasswordDeps,
): Promise<{ ok: true } | { ok: false; error: ChangePasswordError }> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { currentPassword, newPassword, confirmPassword } = parsed.data;

  if (newPassword.length < MIN_PASSWORD_LENGTH) return { ok: false, error: "TOO_SHORT" };
  if (newPassword !== confirmPassword) return { ok: false, error: "MISMATCH" };

  const hash = await deps.findPasswordHash(userId);
  if (!(await deps.verifyPassword(currentPassword, hash))) return { ok: false, error: "WRONG_PASSWORD" };
  if (newPassword === currentPassword) return { ok: false, error: "SAME_PASSWORD" };

  await deps.updatePassword(userId, await deps.hashPassword(newPassword));
  return { ok: true };
}
