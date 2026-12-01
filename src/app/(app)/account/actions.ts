"use server";

import { changePassword, MIN_PASSWORD_LENGTH } from "@/modules/auth/application/change-password";
import { requireUser } from "@/modules/auth/infrastructure/dal";
import { checkLoginAllowed, registerLoginFailure, registerLoginSuccess } from "@/modules/auth/infrastructure/login-limiter";
import { hashPassword, verifyPassword } from "@/modules/auth/infrastructure/password";
import { createSession } from "@/modules/auth/infrastructure/session-cookie";
import { findPasswordHash, updatePassword } from "@/modules/users/infrastructure/user-repository";

export type ChangePasswordState = { error?: string; success?: boolean } | undefined;

const ERRORS: Record<string, string> = {
  INVALID_INPUT: "Fill in all the fields.",
  TOO_SHORT: `The new password needs at least ${MIN_PASSWORD_LENGTH} characters.`,
  MISMATCH: "The new password and its confirmation do not match.",
  SAME_PASSWORD: "The new password must be different from the current one.",
  WRONG_PASSWORD: "The current password is not correct.",
};

export async function changePasswordAction(_prev: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  const user = await requireUser();

  // Same limiter as the login: a hijacked session must not be able to guess the password here.
  const limit = await checkLoginAllowed(user.email);
  if (!limit.allowed) {
    return { error: `Too many failed attempts. Try again in ${Math.ceil(limit.retryAfterMs / 60_000)} min.` };
  }

  const result = await changePassword(
    {
      currentPassword: formData.get("currentPassword"),
      newPassword: formData.get("newPassword"),
      confirmPassword: formData.get("confirmPassword"),
    },
    user.id,
    { findPasswordHash, verifyPassword, hashPassword, updatePassword },
  );

  if (!result.ok) {
    if (result.error === "WRONG_PASSWORD") await registerLoginFailure(user.email);
    return { error: ERRORS[result.error] };
  }

  registerLoginSuccess(user.email);
  // Every older session is now revoked; issue a fresh one so this device stays signed in.
  await createSession({ userId: user.id, role: user.role });
  return { success: true };
}
