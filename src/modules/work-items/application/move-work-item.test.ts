import { describe, expect, it, vi } from "vitest";
import { moveWorkItem, type MoveDeps } from "./move-work-item";

type Item = { id: number; projectId: string; state: "NEW" | "ACTIVE" | "RESOLVED" | "CLOSED" };

function deps(items: Item[]): MoveDeps & { applyMove: ReturnType<typeof vi.fn> } {
  return {
    findItems: async (ids) => items.filter((i) => ids.includes(i.id)),
    applyMove: vi.fn(async () => {}),
  };
}

const items: Item[] = [
  { id: 1, projectId: "p1", state: "NEW" },
  { id: 2, projectId: "p1", state: "ACTIVE" },
  { id: 3, projectId: "p1", state: "ACTIVE" },
  { id: 9, projectId: "other", state: "ACTIVE" },
];

describe("moveWorkItem", () => {
  it("moves a card to another column, recording the state change and the new order", async () => {
    const d = deps(items);
    const result = await moveWorkItem({ id: 1, toState: "ACTIVE", orderedIds: [2, 1, 3] }, "u1", d);
    expect(result).toEqual({ ok: true });
    expect(d.applyMove).toHaveBeenCalledWith({
      id: 1,
      stateChange: { field: "state", oldValue: "NEW", newValue: "ACTIVE" },
      toState: "ACTIVE",
      order: [
        { id: 2, boardOrder: 0 },
        { id: 1, boardOrder: 1000 },
        { id: 3, boardOrder: 2000 },
      ],
      actorId: "u1",
    });
  });

  it("reorders inside the same column without a state change", async () => {
    const d = deps(items);
    await moveWorkItem({ id: 3, toState: "ACTIVE", orderedIds: [3, 2] }, "u1", d);
    expect(d.applyMove).toHaveBeenCalledWith(expect.objectContaining({ stateChange: null }));
  });

  it("rejects an order that does not contain the moved card", async () => {
    expect(await moveWorkItem({ id: 1, toState: "ACTIVE", orderedIds: [2, 3] }, "u1", deps(items))).toEqual({
      ok: false,
      error: "INVALID_MOVE",
    });
  });

  it("rejects cards from another project or unknown ids", async () => {
    expect(await moveWorkItem({ id: 2, toState: "ACTIVE", orderedIds: [2, 9] }, "u1", deps(items))).toEqual({
      ok: false,
      error: "INVALID_MOVE",
    });
    expect(await moveWorkItem({ id: 2, toState: "ACTIVE", orderedIds: [2, 404] }, "u1", deps(items))).toEqual({
      ok: false,
      error: "INVALID_MOVE",
    });
  });

  it("rejects unknown states and duplicated ids", async () => {
    expect(await moveWorkItem({ id: 2, toState: "DONE", orderedIds: [2] }, "u1", deps(items))).toEqual({
      ok: false,
      error: "INVALID_MOVE",
    });
    expect(await moveWorkItem({ id: 2, toState: "ACTIVE", orderedIds: [2, 2] }, "u1", deps(items))).toEqual({
      ok: false,
      error: "INVALID_MOVE",
    });
  });
});
