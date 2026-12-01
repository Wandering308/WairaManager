import { describe, expect, it, vi } from "vitest";
import { changePassword, type ChangePasswordDeps } from "./change-password";

function deps(overrides: Partial<ChangePasswordDeps> = {}) {
  const d = {
    findPasswordHash: async (id: string) => (id === "u1" ? "hash:old-password" : null),
    verifyPassword: async (plain: string, hash: string | null) => hash === `hash:${plain}`,
    hashPassword: async (plain: string) => `hash:${plain}`,
    updatePassword: vi.fn(async () => {}),
    ...overrides,
  };
  return d;
}

const valid = { currentPassword: "old-password", newPassword: "new-password-123", confirmPassword: "new-password-123" };

describe("changePassword", () => {
  it("stores the new hash when the current password is right", async () => {
    const d = deps();
    expect(await changePassword(valid, "u1", d)).toEqual({ ok: true });
    expect(d.updatePassword).toHaveBeenCalledWith("u1", "hash:new-password-123");
  });

  it("rejects a wrong current password", async () => {
    const d = deps();
    expect(await changePassword({ ...valid, currentPassword: "guess" }, "u1", d)).toEqual({
      ok: false,
      error: "WRONG_PASSWORD",
    });
    expect(d.updatePassword).not.toHaveBeenCalled();
  });

  it("rejects a confirmation that does not match", async () => {
    expect(await changePassword({ ...valid, confirmPassword: "other-password" }, "u1", deps())).toEqual({
      ok: false,
      error: "MISMATCH",
    });
  });

  it("rejects new passwords that are too short or equal to the current one", async () => {
    expect(await changePassword({ ...valid, newPassword: "short", confirmPassword: "short" }, "u1", deps())).toEqual({
      ok: false,
      error: "TOO_SHORT",
    });
    expect(
      await changePassword({ ...valid, newPassword: "old-password", confirmPassword: "old-password" }, "u1", deps()),
    ).toEqual({ ok: false, error: "SAME_PASSWORD" });
  });

  it("fails safely for an unknown user", async () => {
    expect(await changePassword(valid, "ghost", deps())).toEqual({ ok: false, error: "WRONG_PASSWORD" });
  });
});
