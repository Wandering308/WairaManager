import { describe, expect, it, vi } from "vitest";
import { login, type LoginDeps, type UserRecord } from "./login";

const admin: UserRecord = {
  id: "u1",
  email: "admin@waira.dev",
  name: "Admin",
  role: "ADMIN",
  active: true,
  passwordHash: "hash:secret123",
};

function deps(users: UserRecord[]): LoginDeps {
  return {
    findUserByEmail: async (email) => users.find((u) => u.email === email) ?? null,
    verifyPassword: async (plain, hash) => hash !== null && hash === `hash:${plain}`,
  };
}

describe("login", () => {
  it("returns the user for valid credentials, normalizing the email", async () => {
    const result = await login({ email: "  Admin@Waira.dev ", password: "secret123" }, deps([admin]));
    expect(result).toEqual({ ok: true, user: { id: "u1", name: "Admin", role: "ADMIN" } });
  });

  it("rejects malformed input", async () => {
    const result = await login({ email: "not-an-email", password: "x" }, deps([admin]));
    expect(result).toEqual({ ok: false, error: "INVALID_INPUT" });
  });

  it("uses the same generic error for unknown email and wrong password", async () => {
    const unknown = await login({ email: "ghost@waira.dev", password: "secret123" }, deps([admin]));
    const wrong = await login({ email: "admin@waira.dev", password: "wrongpass" }, deps([admin]));
    expect(unknown).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
    expect(wrong).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
  });

  it("still runs a password check for unknown emails so timing does not reveal accounts", async () => {
    const d = deps([admin]);
    const spy = vi.spyOn(d, "verifyPassword");
    await login({ email: "ghost@waira.dev", password: "secret123" }, d);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("rejects deactivated users", async () => {
    const result = await login(
      { email: "admin@waira.dev", password: "secret123" },
      deps([{ ...admin, active: false }]),
    );
    expect(result).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
  });
});
