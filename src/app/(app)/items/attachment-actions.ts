"use server";

import { refresh } from "next/cache";
import { deleteAttachment, uploadAttachment } from "@/modules/attachments/application/attachment-use-cases";
import { MAX_UPLOAD_BYTES } from "@/modules/attachments/domain/upload";
import { attachmentDeps } from "@/modules/attachments/infrastructure/attachment-repository";
import { requireUser } from "@/modules/auth/infrastructure/dal";

export type UploadState = { error?: string; uploaded?: number } | undefined;

const MAX_MB = MAX_UPLOAD_BYTES / 1024 / 1024;
const ERRORS: Record<string, string> = {
  NOT_FOUND: "The work item no longer exists.",
  EMPTY: "The file is empty.",
  TOO_LARGE: `Each file can be up to ${MAX_MB} MB.`,
  UNSUPPORTED_TYPE: "Allowed: images (JPG, PNG, GIF, WebP, HEIC), PDF, MP4 and .txt/.log files.",
};

export async function uploadAttachmentsAction(workItemId: number, _prev: UploadState, formData: FormData): Promise<UploadState> {
  const user = await requireUser();
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Choose at least one file." };

  let uploaded = 0;
  const errors: string[] = [];
  for (const file of files) {
    // Check the size before reading the whole file into memory
    if (file.size > MAX_UPLOAD_BYTES) {
      errors.push(`${file.name}: ${ERRORS.TOO_LARGE}`);
      continue;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await uploadAttachment({ workItemId, name: file.name, bytes }, user.id, attachmentDeps);
    if (result.ok) uploaded++;
    else errors.push(`${file.name}: ${ERRORS[result.error]}`);
  }

  if (uploaded > 0) refresh();
  return { uploaded, error: errors.length ? errors.join(" ") : undefined };
}

export async function deleteAttachmentAction(formData: FormData) {
  const user = await requireUser();
  await deleteAttachment(String(formData.get("attachmentId")), user, attachmentDeps);
  refresh();
}
