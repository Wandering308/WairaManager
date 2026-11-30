import { describe, expect, it, vi } from "vitest";
import { createProject, type CreateProjectDeps } from "./create-project";

function deps(existingKeys: string[] = []): CreateProjectDeps {
  return {
    keyExists: async (key) => existingKeys.includes(key),
    insertProject: vi.fn(async () => ({ id: "p1" })),
  };
}

describe("createProject", () => {
  it("creates the project with the normalized key", async () => {
    const d = deps();
    expect(await createProject({ key: "res", name: "Reservas" }, d)).toEqual({ ok: true, key: "RES" });
    expect(d.insertProject).toHaveBeenCalledWith({ key: "RES", name: "Reservas", description: undefined });
  });

  it("rejects a key already in use", async () => {
    const d = deps(["RES"]);
    expect(await createProject({ key: "res", name: "Other" }, d)).toEqual({ ok: false, error: "KEY_TAKEN" });
    expect(d.insertProject).not.toHaveBeenCalled();
  });

  it("rejects invalid input", async () => {
    expect(await createProject({ key: "", name: "" }, deps())).toEqual({ ok: false, error: "INVALID_INPUT" });
  });
});
