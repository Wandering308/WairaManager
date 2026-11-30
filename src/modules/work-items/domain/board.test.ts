import { describe, expect, it } from "vitest";
import { moveCard, type BoardColumns } from "./board";

const board = (): BoardColumns<{ id: number }> => ({
  NEW: [{ id: 1 }, { id: 2 }],
  ACTIVE: [{ id: 3 }],
  RESOLVED: [],
  CLOSED: [],
});

describe("moveCard", () => {
  it("moves a card to another column at the given index", () => {
    const next = moveCard(board(), 2, "ACTIVE", 0);
    expect(next.NEW.map((c) => c.id)).toEqual([1]);
    expect(next.ACTIVE.map((c) => c.id)).toEqual([2, 3]);
  });

  it("appends when the index is past the end, including empty columns", () => {
    expect(moveCard(board(), 1, "RESOLVED", 99).RESOLVED.map((c) => c.id)).toEqual([1]);
  });

  it("reorders inside the same column", () => {
    expect(moveCard(board(), 1, "NEW", 1).NEW.map((c) => c.id)).toEqual([2, 1]);
  });

  it("returns the board unchanged for an unknown card", () => {
    const original = board();
    expect(moveCard(original, 42, "ACTIVE", 0)).toBe(original);
  });

  it("does not mutate the input", () => {
    const original = board();
    moveCard(original, 2, "ACTIVE", 0);
    expect(original.NEW.map((c) => c.id)).toEqual([1, 2]);
  });
});
