import { z } from "zod";
import { commentBodySchema } from "../domain/comment";

type Actor = { id: string; role: "ADMIN" | "MEMBER" };

export type CommentDeps = {
  workItemExists(id: number): Promise<boolean>;
  findComment(id: string): Promise<{ id: string; authorId: string; workItemId: number } | null>;
  insertComment(data: { workItemId: number; authorId: string; body: string }): Promise<{ id: string }>;
  /** Saves the new body and stamps editedAt. */
  updateComment(id: string, body: string): Promise<void>;
  removeComment(id: string): Promise<void>;
};

const newCommentSchema = z.object({ workItemId: z.number().int().positive(), body: commentBodySchema });
const editSchema = z.object({ id: z.string().min(1), body: commentBodySchema });

export async function addComment(
  input: unknown,
  authorId: string,
  deps: CommentDeps,
): Promise<{ ok: true; id: string } | { ok: false; error: "INVALID_INPUT" | "NOT_FOUND" }> {
  const parsed = newCommentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  if (!(await deps.workItemExists(parsed.data.workItemId))) return { ok: false, error: "NOT_FOUND" };

  const { id } = await deps.insertComment({ ...parsed.data, authorId });
  return { ok: true, id };
}

export async function editComment(
  input: unknown,
  actor: Actor,
  deps: CommentDeps,
): Promise<{ ok: true; workItemId: number } | { ok: false; error: "INVALID_INPUT" | "NOT_FOUND" | "FORBIDDEN" }> {
  const parsed = editSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const comment = await deps.findComment(parsed.data.id);
  if (!comment) return { ok: false, error: "NOT_FOUND" };
  // Only the author edits: admins moderate by deleting, never by rewriting someone's words.
  if (comment.authorId !== actor.id) return { ok: false, error: "FORBIDDEN" };

  await deps.updateComment(comment.id, parsed.data.body);
  return { ok: true, workItemId: comment.workItemId };
}

export async function deleteComment(
  id: string,
  actor: Actor,
  deps: CommentDeps,
): Promise<{ ok: true; workItemId: number } | { ok: false; error: "NOT_FOUND" | "FORBIDDEN" }> {
  const comment = await deps.findComment(id);
  if (!comment) return { ok: false, error: "NOT_FOUND" };
  if (comment.authorId !== actor.id && actor.role !== "ADMIN") return { ok: false, error: "FORBIDDEN" };

  await deps.removeComment(comment.id);
  return { ok: true, workItemId: comment.workItemId };
}
