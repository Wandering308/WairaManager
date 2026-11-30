import "server-only";
import { prisma } from "@/shared/infrastructure/prisma";
import type { CommentDeps } from "../application/comment-use-cases";

export const commentDeps: CommentDeps = {
  workItemExists: async (id) => (await prisma.workItem.count({ where: { id } })) > 0,

  findComment: (id) => prisma.comment.findUnique({ where: { id }, select: { id: true, authorId: true, workItemId: true } }),

  insertComment: (data) => prisma.comment.create({ data, select: { id: true } }),

  updateComment: async (id, body) => {
    await prisma.comment.update({ where: { id }, data: { body, editedAt: new Date() } });
  },

  removeComment: async (id) => {
    await prisma.comment.delete({ where: { id } });
  },
};

export function listComments(workItemId: number) {
  return prisma.comment.findMany({
    where: { workItemId },
    orderBy: { createdAt: "asc" },
    select: { id: true, body: true, createdAt: true, editedAt: true, authorId: true, author: { select: { name: true } } },
  });
}
