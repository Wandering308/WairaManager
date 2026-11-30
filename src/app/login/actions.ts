"use server";

import { redirect } from "next/navigation";
import { login } from "@/modules/auth/application/login";
import { verifyPassword } from "@/modules/auth/infrastructure/password";
import {
  checkLoginAllowed,
  registerLoginFailure,
  registerLoginSuccess,
} from "@/modules/auth/infrastructure/login-limiter";
import { createSession, deleteSession } from "@/modules/auth/infrastructure/session-cookie";
import { findUserByEmail } from "@/modules/users/infrastructure/user-repository";

export type LoginState = { error?: string } | undefined;

const MESSAGES = {
  INVALID_INPUT: "Enter a valid email and password.",
  INVALID_CREDENTIALS: "Incorrect email or password.",
} as const;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = formData.get("email");

  const limit = await checkLoginAllowed(email);
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterMs / 60_000);
    return { error: `Too many failed attempts. Try again in ${minutes} min.` };
  }

  const result = await login({ email, password: formData.get("password") }, { findUserByEmail, verifyPassword });
  if (!result.ok) {
    if (result.error === "INVALID_CREDENTIALS") await registerLoginFailure(email);
    return { error: MESSAGES[result.error] };
  }

  registerLoginSuccess(email);
  await createSession({ userId: result.user.id, role: result.user.role });
  redirect("/");
}

export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}
