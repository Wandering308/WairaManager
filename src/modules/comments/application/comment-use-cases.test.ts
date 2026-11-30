import { describe, expect, it, vi } from "vitest";
import { addComment, deleteComment, editComment, type CommentDeps } from "./comment-use-cases";

const member = { id: "u1", role: "MEMBER" as const };
const other = { id: "u2", role: "MEMBER" as const };
const admin = { id: "boss", role: "ADMIN" as const };

function deps(): CommentDeps & {
  insertComment: ReturnType<typeof vi.fn>;
  updateComment: ReturnType<typeof vi.fn>;
  removeComment: ReturnType<typeof vi.fn>;
} {
  return {
    workItemExists: async (id) => id === 3,
    findComment: async (id) => (id === "c1" ? { id, authorId: "u1", workItemId: 3 } : null),
    insertComment: vi.fn(async () => ({ id: "new" })),
    updateComment: vi.fn(async () => {}),
    removeComment: vi.fn(async () => {}),
  };
}

describe("addComment", () => {
  it("stores the trimmed body for an existing item", async () => {
    const d = deps();
    expect(await addComment({ workItemId: 3, body: "  Looks good  " }, member.id, d)).toEqual({ ok: true, id: "new" });
    expect(d.insertComment).toHaveBeenCalledWith({ workItemId: 3, authorId: "u1", body: "Looks good" });
  });

  it("rejects empty bodies and unknown items", async () => {
    expect(await addComment({ workItemId: 3, body: " " }, member.id, deps())).toEqual({ ok: false, error: "INVALID_INPUT" });
    expect(await addComment({ workItemId: 99, body: "Hi" }, member.id, deps())).toEqual({ ok: false, error: "NOT_FOUND" });
  });
});

describe("editComment", () => {
  it("lets only the author edit", async () => {
    const d = deps();
    expect(await editComment({ id: "c1", body: "Updated" }, member, d)).toEqual({ ok: true, workItemId: 3 });
    expect(d.updateComment).toHaveBeenCalledWith("c1", "Updated");
    expect(await editComment({ id: "c1", body: "Hijack" }, other, d)).toEqual({ ok: false, error: "FORBIDDEN" });
    // Admins moderate by deleting, not by putting words in someone's mouth
    expect(await editComment({ id: "c1", body: "Hijack" }, admin, d)).toEqual({ ok: false, error: "FORBIDDEN" });
  });

  it("rejects unknown comments and empty bodies", async () => {
    expect(await editComment({ id: "nope", body: "x" }, member, deps())).toEqual({ ok: false, error: "NOT_FOUND" });
    expect(await editComment({ id: "c1", body: "" }, member, deps())).toEqual({ ok: false, error: "INVALID_INPUT" });
  });
});

describe("deleteComment", () => {
  it("lets the author or an admin delete", async () => {
    expect(await deleteComment("c1", member, deps())).toEqual({ ok: true, workItemId: 3 });
    expect(await deleteComment("c1", admin, deps())).toEqual({ ok: true, workItemId: 3 });
  });

  it("forbids other members", async () => {
    const d = deps();
    expect(await deleteComment("c1", other, d)).toEqual({ ok: false, error: "FORBIDDEN" });
    expect(d.removeComment).not.toHaveBeenCalled();
  });
});
