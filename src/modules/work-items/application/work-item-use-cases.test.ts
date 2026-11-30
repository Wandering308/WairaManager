import { describe, expect, it, vi } from "vitest";
import type { WorkItemType } from "../domain/work-item";
import { addLink, createWorkItem, updateWorkItem, type WorkItemDeps, type WorkItemSnapshot } from "./work-item-use-cases";

type Node = { id: number; type: WorkItemType; projectId: string };

const story: WorkItemSnapshot = {
  id: 2,
  projectId: "p1",
  type: "STORY",
  title: "Booking flow",
  description: null,
  state: "NEW",
  priority: 2,
  severity: null,
  reproSteps: null,
  environment: null,
  parentId: 1,
  assigneeId: null,
};

function deps(overrides: Partial<WorkItemDeps> = {}) {
  const nodes: Node[] = [
    { id: 1, type: "EPIC", projectId: "p1" },
    { id: 2, type: "STORY", projectId: "p1" },
    { id: 3, type: "TASK", projectId: "p1" },
    { id: 9, type: "EPIC", projectId: "other" },
  ];
  const d: WorkItemDeps = {
    findProject: async (id) => (id === "p1" ? { id, archived: false } : id === "archived" ? { id, archived: true } : null),
    findNode: async (id) => nodes.find((n) => n.id === id) ?? null,
    isActiveUser: async (id) => id === "u1",
    findSnapshot: async (id) => (id === 2 ? story : null),
    insertWorkItem: vi.fn(async () => ({ id: 10 })),
    saveChanges: vi.fn(async () => {}),
    linkExists: async () => false,
    insertLink: vi.fn(async () => {}),
    ...overrides,
  };
  return d;
}

describe("createWorkItem", () => {
  it("creates a task under a story", async () => {
    const d = deps();
    const result = await createWorkItem({ type: "TASK", title: "Write tests", parentId: "2" }, "p1", "u1", d);
    expect(result).toEqual({ ok: true, id: 10 });
    expect(d.insertWorkItem).toHaveBeenCalledWith(
      expect.objectContaining({ type: "TASK", parentId: 2, projectId: "p1", createdById: "u1" }),
    );
  });

  it("rejects a parent that breaks the hierarchy", async () => {
    const result = await createWorkItem({ type: "TASK", title: "Write tests", parentId: "1" }, "p1", "u1", deps());
    expect(result).toEqual({ ok: false, error: "INVALID_PARENT" });
  });

  it("rejects a parent from another project", async () => {
    const result = await createWorkItem({ type: "STORY", title: "Cross project", parentId: "9" }, "p1", "u1", deps());
    expect(result).toEqual({ ok: false, error: "INVALID_PARENT" });
  });

  it("rejects archived or missing projects", async () => {
    expect(await createWorkItem({ type: "EPIC", title: "New epic" }, "archived", "u1", deps())).toEqual({
      ok: false,
      error: "PROJECT_UNAVAILABLE",
    });
    expect(await createWorkItem({ type: "EPIC", title: "New epic" }, "nope", "u1", deps())).toEqual({
      ok: false,
      error: "PROJECT_UNAVAILABLE",
    });
  });

  it("rejects an inactive or unknown assignee", async () => {
    const result = await createWorkItem({ type: "EPIC", title: "New epic", assigneeId: "ghost" }, "p1", "u1", deps());
    expect(result).toEqual({ ok: false, error: "INVALID_ASSIGNEE" });
  });
});

describe("updateWorkItem", () => {
  const form = { title: "Booking flow", state: "ACTIVE", priority: "2", parentId: "1", assigneeId: "u1", description: "" };

  it("saves only the fields that changed, with their audit entries", async () => {
    const d = deps();
    expect(await updateWorkItem(2, form, "u1", d)).toEqual({ ok: true });
    expect(d.saveChanges).toHaveBeenCalledWith(
      2,
      { state: "ACTIVE", assigneeId: "u1" },
      [
        { field: "state", oldValue: "NEW", newValue: "ACTIVE" },
        { field: "assigneeId", oldValue: null, newValue: "u1" },
      ],
      "u1",
    );
  });

  it("does nothing when nothing changed", async () => {
    const d = deps();
    await updateWorkItem(2, { ...form, state: "NEW", assigneeId: "" }, "u1", d);
    expect(d.saveChanges).not.toHaveBeenCalled();
  });

  it("does not clear a bug's severity when the form omits it", async () => {
    const bug: WorkItemSnapshot = { ...story, type: "BUG", severity: "HIGH", reproSteps: "steps", environment: "iOS" };
    const d = deps({ findSnapshot: async () => bug });
    await updateWorkItem(2, { ...form, state: "NEW", assigneeId: "", severity: "", reproSteps: "steps", environment: "iOS" }, "u1", d);
    expect(d.saveChanges).not.toHaveBeenCalled();
  });

  it("rejects making an item its own parent", async () => {
    expect(await updateWorkItem(2, { ...form, parentId: "2" }, "u1", deps())).toEqual({ ok: false, error: "INVALID_PARENT" });
  });

  it("returns NOT_FOUND for unknown items", async () => {
    expect(await updateWorkItem(99, form, "u1", deps())).toEqual({ ok: false, error: "NOT_FOUND" });
  });
});

describe("addLink", () => {
  it("links two existing items, even across projects", async () => {
    const d = deps();
    expect(await addLink({ sourceId: 2, targetId: "9", type: "BLOCKS" }, "u1", d)).toEqual({ ok: true });
    expect(d.insertLink).toHaveBeenCalledWith(2, 9, "BLOCKS", "u1");
  });

  it("rejects self links, unknown targets and duplicates", async () => {
    expect(await addLink({ sourceId: 2, targetId: "2", type: "RELATED" }, "u1", deps())).toEqual({ ok: false, error: "INVALID_LINK" });
    expect(await addLink({ sourceId: 2, targetId: "404", type: "RELATED" }, "u1", deps())).toEqual({ ok: false, error: "INVALID_LINK" });
    expect(
      await addLink({ sourceId: 2, targetId: "3", type: "RELATED" }, "u1", deps({ linkExists: async () => true })),
    ).toEqual({ ok: false, error: "LINK_EXISTS" });
  });
});
