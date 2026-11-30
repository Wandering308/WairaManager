import { newProjectSchema, type NewProject } from "../domain/project";

export type CreateProjectDeps = {
  keyExists(key: string): Promise<boolean>;
  insertProject(project: NewProject): Promise<{ id: string }>;
};

export type CreateProjectResult =
  | { ok: true; key: string }
  | { ok: false; error: "INVALID_INPUT" | "KEY_TAKEN" };

export async function createProject(input: unknown, deps: CreateProjectDeps): Promise<CreateProjectResult> {
  const parsed = newProjectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  if (await deps.keyExists(parsed.data.key)) return { ok: false, error: "KEY_TAKEN" };

  await deps.insertProject(parsed.data);
  return { ok: true, key: parsed.data.key };
}
