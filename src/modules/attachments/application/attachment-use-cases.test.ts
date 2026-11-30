import { describe, expect, it, vi } from "vitest";
import { deleteAttachment, uploadAttachment, type AttachmentDeps } from "./attachment-use-cases";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

function deps(overrides: Partial<AttachmentDeps> = {}): AttachmentDeps {
  return {
    workItemExists: async (id) => id === 3,
    newStorageKey: (workItemId, ext) => `${workItemId}/fixed-uuid${ext}`,
    storage: { save: vi.fn(async () => {}), delete: vi.fn(async () => {}) },
    insertAttachment: vi.fn(async () => ({ id: "a1" })),
    findAttachment: async (id) => (id === "a1" ? { id, uploadedById: "u1", storageKey: "3/fixed-uuid.png", workItemId: 3, fileName: "s.png" } : null),
    removeAttachment: vi.fn(async () => {}),
    ...overrides,
  };
}

describe("uploadAttachment", () => {
  it("stores the bytes under a generated key and records the attachment", async () => {
    const d = deps();
    const result = await uploadAttachment({ workItemId: 3, name: "../shot.png", bytes: PNG }, "u1", d);
    expect(result).toEqual({ ok: true, id: "a1" });
    expect(d.storage.save).toHaveBeenCalledWith("3/fixed-uuid.png", PNG);
    expect(d.insertAttachment).toHaveBeenCalledWith({
      workItemId: 3,
      uploadedById: "u1",
      fileName: "shot.png",
      mimeType: "image/png",
      size: PNG.length,
      storageKey: "3/fixed-uuid.png",
    });
  });

  it("does not store anything for an unknown work item or a rejected file", async () => {
    const d = deps();
    expect(await uploadAttachment({ workItemId: 99, name: "a.png", bytes: PNG }, "u1", d)).toEqual({ ok: false, error: "NOT_FOUND" });
    expect(await uploadAttachment({ workItemId: 3, name: "a.exe", bytes: new Uint8Array([0x4d, 0x5a]) }, "u1", d)).toEqual({
      ok: false,
      error: "UNSUPPORTED_TYPE",
    });
    expect(d.storage.save).not.toHaveBeenCalled();
  });

  it("removes the stored file if saving the record fails", async () => {
    const d = deps({ insertAttachment: vi.fn(async () => Promise.reject(new Error("db down"))) });
    await expect(uploadAttachment({ workItemId: 3, name: "a.png", bytes: PNG }, "u1", d)).rejects.toThrow("db down");
    expect(d.storage.delete).toHaveBeenCalledWith("3/fixed-uuid.png");
  });
});

describe("deleteAttachment", () => {
  it("lets the uploader delete it", async () => {
    const d = deps();
    expect(await deleteAttachment("a1", { id: "u1", role: "MEMBER" }, d)).toEqual({ ok: true, workItemId: 3 });
    expect(d.removeAttachment).toHaveBeenCalledWith("a1", "u1");
    expect(d.storage.delete).toHaveBeenCalledWith("3/fixed-uuid.png");
  });

  it("lets an admin delete anyone's attachment", async () => {
    expect(await deleteAttachment("a1", { id: "boss", role: "ADMIN" }, deps())).toEqual({ ok: true, workItemId: 3 });
  });

  it("forbids other members", async () => {
    const d = deps();
    expect(await deleteAttachment("a1", { id: "u2", role: "MEMBER" }, d)).toEqual({ ok: false, error: "FORBIDDEN" });
    expect(d.storage.delete).not.toHaveBeenCalled();
  });
});
