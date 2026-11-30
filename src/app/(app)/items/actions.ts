"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/modules/auth/infrastructure/dal";
import { findProjectByKey } from "@/modules/projects/infrastructure/project-repository";
import { addLink, createWorkItem, updateWorkItem } from "@/modules/work-items/application/work-item-use-cases";
import { moveWorkItem } from "@/modules/work-items/application/move-work-item";
import { moveDeps, removeLink, workItemDeps } from "@/modules/work-items/infrastructure/work-item-repository";

export type FormState = { error?: string; saved?: boolean } | undefined;

const ERRORS: Record<string, string> = {
  INVALID_INPUT: "Check the fields: the title needs at least 3 characters.",
  INVALID_PARENT: "That parent is not allowed (Epic > Story > Task; bugs go under a Story or Epic).",
  INVALID_ASSIGNEE: "The assignee is not an active team member.",
  PROJECT_UNAVAILABLE: "The project does not exist or is archived.",
  NOT_FOUND: "The work item no longer exists.",
  INVALID_LINK: "Enter the number of another existing work item.",
  LINK_EXISTS: "That link already exists.",
};

const fields = (formData: FormData) => Object.fromEntries(formData.entries());

export async function createWorkItemAction(projectKey: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const project = await findProjectByKey(projectKey);
  if (!project) return { error: ERRORS.PROJECT_UNAVAILABLE };

  const result = await createWorkItem(fields(formData), project.id, user.id, workItemDeps);
  if (!result.ok) return { error: ERRORS[result.error] };
  redirect(`/items/${result.id}`);
}

export async function updateWorkItemAction(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const result = await updateWorkItem(id, fields(formData), user.id, workItemDeps);
  if (!result.ok) return { error: ERRORS[result.error] };
  refresh();
  return { saved: true };
}

export async function addLinkAction(sourceId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const result = await addLink(
    { sourceId, targetId: String(formData.get("targetId") ?? "").replace("#", ""), type: formData.get("type") },
    user.id,
    workItemDeps,
  );
  if (!result.ok) return { error: ERRORS[result.error] };
  refresh();
  return { saved: true };
}

/** Called by the board after a drag & drop. Returns an error message or null. */
export async function moveWorkItemAction(move: { id: number; toState: string; orderedIds: number[] }) {
  const user = await requireUser();
  const result = await moveWorkItem(move, user.id, moveDeps);
  return result.ok ? null : "That move is not valid any more. The board was reloaded.";
}

export async function removeLinkAction(formData: FormData) {
  const user = await requireUser();
  await removeLink(String(formData.get("linkId")), user.id);
  refresh();
}
