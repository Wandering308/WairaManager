import { EXTENSION, SNIFF_BYTES, validateUpload } from "../domain/upload";

/** Port: where the bytes live (local disk today, S3/MinIO later). */
export type AttachmentStorage = {
  save(key: string, bytes: Uint8Array): Promise<void>;
  delete(key: string): Promise<void>;
};

export type AttachmentRecord = {
  id: string;
  workItemId: number;
  uploadedById: string;
  storageKey: string;
  fileName: string;
};

export type AttachmentDeps = {
  workItemExists(id: number): Promise<boolean>;
  newStorageKey(workItemId: number, extension: string): string;
  storage: AttachmentStorage;
  insertAttachment(data: {
    workItemId: number;
    uploadedById: string;
    fileName: string;
    mimeType: string;
    size: number;
    storageKey: string;
  }): Promise<{ id: string }>;
  findAttachment(id: string): Promise<AttachmentRecord | null>;
  /** Deletes the record and writes the audit entry. */
  removeAttachment(id: string, actorId: string): Promise<void>;
};

export type UploadError = "NOT_FOUND" | "EMPTY" | "TOO_LARGE" | "UNSUPPORTED_TYPE";

export async function uploadAttachment(
  input: { workItemId: number; name: string; bytes: Uint8Array },
  actorId: string,
  deps: AttachmentDeps,
): Promise<{ ok: true; id: string } | { ok: false; error: UploadError }> {
  if (!(await deps.workItemExists(input.workItemId))) return { ok: false, error: "NOT_FOUND" };

  const check = validateUpload({ name: input.name, size: input.bytes.length, head: input.bytes.subarray(0, SNIFF_BYTES) });
  if (!check.ok) return check;

  // The key never contains user input: no path tricks through file names.
  const storageKey = deps.newStorageKey(input.workItemId, EXTENSION[check.mimeType]);
  await deps.storage.save(storageKey, input.bytes);

  try {
    const { id } = await deps.insertAttachment({
      workItemId: input.workItemId,
      uploadedById: actorId,
      fileName: check.fileName,
      mimeType: check.mimeType,
      size: input.bytes.length,
      storageKey,
    });
    return { ok: true, id };
  } catch (error) {
    await deps.storage.delete(storageKey); // don't leave orphan files behind
    throw error;
  }
}

export async function deleteAttachment(
  id: string,
  actor: { id: string; role: "ADMIN" | "MEMBER" },
  deps: AttachmentDeps,
): Promise<{ ok: true; workItemId: number } | { ok: false; error: "NOT_FOUND" | "FORBIDDEN" }> {
  const attachment = await deps.findAttachment(id);
  if (!attachment) return { ok: false, error: "NOT_FOUND" };
  if (attachment.uploadedById !== actor.id && actor.role !== "ADMIN") return { ok: false, error: "FORBIDDEN" };

  await deps.removeAttachment(id, actor.id);
  await deps.storage.delete(attachment.storageKey);
  return { ok: true, workItemId: attachment.workItemId };
}
