import "server-only";
import { randomUUID } from "node:crypto";
import { prisma } from "@/shared/infrastructure/prisma";
import type { AttachmentDeps } from "../application/attachment-use-cases";
import { LocalDiskStorage } from "./local-disk-storage";

export const attachmentStorage = new LocalDiskStorage(process.env.STORAGE_DIR || "./storage");

export const attachmentDeps: AttachmentDeps = {
  workItemExists: async (id) => (await prisma.workItem.count({ where: { id } })) > 0,

  newStorageKey: (workItemId, extension) => `${workItemId}/${randomUUID()}${extension}`,

  storage: attachmentStorage,

  insertAttachment: (data) =>
    prisma.$transaction(async (tx) => {
      const attachment = await tx.attachment.create({ data, select: { id: true } });
      await tx.historyEntry.create({
        data: { workItemId: data.workItemId, actorId: data.uploadedById, field: "attachment", newValue: data.fileName },
      });
      return attachment;
    }),

  findAttachment: (id) =>
    prisma.attachment.findUnique({
      where: { id },
      select: { id: true, workItemId: true, uploadedById: true, storageKey: true, fileName: true },
    }),

  removeAttachment: async (id, actorId) => {
    await prisma.$transaction(async (tx) => {
      const attachment = await tx.attachment.delete({ where: { id }, select: { workItemId: true, fileName: true } });
      await tx.historyEntry.create({
        data: { workItemId: attachment.workItemId, actorId, field: "attachment", oldValue: attachment.fileName },
      });
    });
  },
};

export function findAttachmentForDownload(id: string) {
  return prisma.attachment.findUnique({
    where: { id },
    select: { storageKey: true, fileName: true, mimeType: true, size: true },
  });
}
