import { newUserSchema } from "../domain/new-user";

export type CreateUserDeps = {
  emailExists(email: string): Promise<boolean>;
  hashPassword(plain: string): Promise<string>;
  insertUser(user: { name: string; email: string; role: "ADMIN" | "MEMBER"; passwordHash: string }): Promise<{ id: string }>;
};

export type CreateUserResult =
  | { ok: true; id: string }
  | { ok: false; error: "INVALID_INPUT" | "EMAIL_TAKEN"; fieldErrors?: Record<string, string[] | undefined> };

export async function createUser(input: unknown, deps: CreateUserDeps): Promise<CreateUserResult> {
  const parsed = newUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "INVALID_INPUT", fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { password, ...data } = parsed.data;
  if (await deps.emailExists(data.email)) return { ok: false, error: "EMAIL_TAKEN" };

  const { id } = await deps.insertUser({ ...data, passwordHash: await deps.hashPassword(password) });
  return { ok: true, id };
}
