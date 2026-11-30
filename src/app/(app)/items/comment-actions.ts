"use server";

import { refresh } from "next/cache";
import { addComment, deleteComment, editComment } from "@/modules/comments/application/comment-use-cases";
import { MAX_COMMENT_LENGTH } from "@/modules/comments/domain/comment";
import { commentDeps } from "@/modules/comments/infrastructure/comment-repository";
import { requireUser } from "@/modules/auth/infrastructure/dal";

export type CommentFormState = { error?: string; saved?: number } | undefined;

const ERRORS: Record<string, string> = {
  INVALID_INPUT: `Write something (up to ${MAX_COMMENT_LENGTH} characters).`,
  NOT_FOUND: "It no longer exists.",
  FORBIDDEN: "You can only edit your own comments.",
};

export async function addCommentAction(workItemId: number, _prev: CommentFormState, formData: FormData): Promise<CommentFormState> {
  const user = await requireUser();
  const result = await addComment({ workItemId, body: formData.get("body") }, user.id, commentDeps);
  if (!result.ok) return { error: ERRORS[result.error] };
  refresh();
  // A changing value lets the form know it should clear itself
  return { saved: Date.now() };
}

export async function editCommentAction(commentId: string, _prev: CommentFormState, formData: FormData): Promise<CommentFormState> {
  const user = await requireUser();
  const result = await editComment({ id: commentId, body: formData.get("body") }, user, commentDeps);
  if (!result.ok) return { error: ERRORS[result.error] };
  refresh();
  return { saved: Date.now() };
}

export async function deleteCommentAction(formData: FormData) {
  const user = await requireUser();
  await deleteComment(String(formData.get("commentId")), user, commentDeps);
  refresh();
}
