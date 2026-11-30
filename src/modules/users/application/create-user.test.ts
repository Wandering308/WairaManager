import { describe, expect, it, vi } from "vitest";
import { createUser, type CreateUserDeps } from "./create-user";

const valid = { name: "Ana", email: "ana@waira.dev", password: "longpassword", role: "MEMBER" };

function deps(existing: string[] = []): CreateUserDeps {
  return {
    emailExists: async (email) => existing.includes(email),
    hashPassword: async (plain) => `hash:${plain}`,
    insertUser: vi.fn(async () => ({ id: "new-id" })),
  };
}

describe("createUser", () => {
  it("stores the hashed password, never the plain one", async () => {
    const d = deps();
    expect(await createUser(valid, d)).toEqual({ ok: true, id: "new-id" });
    expect(d.insertUser).toHaveBeenCalledWith({
      name: "Ana",
      email: "ana@waira.dev",
      role: "MEMBER",
      passwordHash: "hash:longpassword",
    });
  });

  it("rejects a duplicated email", async () => {
    const d = deps(["ana@waira.dev"]);
    expect(await createUser(valid, d)).toEqual({ ok: false, error: "EMAIL_TAKEN" });
    expect(d.insertUser).not.toHaveBeenCalled();
  });
});
