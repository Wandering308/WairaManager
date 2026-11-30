"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/modules/auth/infrastructure/dal";
import { hashPassword } from "@/modules/auth/infrastructure/password";
import { createUser } from "@/modules/users/application/create-user";
import { emailExists, insertUser, setUserActive } from "@/modules/users/infrastructure/user-repository";

export type CreateUserState = { error?: string; success?: boolean } | undefined;

export async function createUserAction(_prev: CreateUserState, formData: FormData): Promise<CreateUserState> {
  await requireAdmin(); // authorize inside the action, never trust the UI

  const result = await createUser(
    {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      role: formData.get("role"),
    },
    { emailExists, hashPassword, insertUser },
  );

  if (!result.ok) {
    return {
      error:
        result.error === "EMAIL_TAKEN"
          ? "That email is already registered."
          : "Check the fields: name (2+ chars), valid email, password (8+ chars).",
    };
  }
  refresh();
  return { success: true };
}

export async function toggleUserActiveAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  const active = formData.get("active") === "true";
  if (id === admin.id) return; // an admin cannot lock themselves out
  await setUserActive(id, !active);
  refresh();
}
