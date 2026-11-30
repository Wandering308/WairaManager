"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/modules/auth/infrastructure/dal";
import { createProject } from "@/modules/projects/application/create-project";
import { projectKeySchema } from "@/modules/projects/domain/project";
import {
  insertProject,
  keyExists,
  setProjectArchived,
} from "@/modules/projects/infrastructure/project-repository";

export type CreateProjectState = { error?: string } | undefined;

export async function createProjectAction(_prev: CreateProjectState, formData: FormData): Promise<CreateProjectState> {
  await requireAdmin();

  const result = await createProject(
    { key: formData.get("key"), name: formData.get("name"), description: formData.get("description") ?? undefined },
    { keyExists, insertProject },
  );

  if (!result.ok) {
    return {
      error:
        result.error === "KEY_TAKEN"
          ? "That key is already used by another project."
          : "Key: 2-6 letters/digits starting with a letter. Name: 2-80 characters.",
    };
  }
  redirect(`/projects/${result.key}`);
}

export async function setProjectArchivedAction(formData: FormData) {
  await requireAdmin();
  const key = projectKeySchema.parse(formData.get("key"));
  await setProjectArchived(key, formData.get("archived") === "true");
  refresh();
}
