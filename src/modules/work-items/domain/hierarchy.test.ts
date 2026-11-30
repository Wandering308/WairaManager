import { describe, expect, it } from "vitest";
import { canBeChildOf } from "./hierarchy";

describe("canBeChildOf", () => {
  it("allows the Epic > Story > Task chain", () => {
    expect(canBeChildOf("STORY", "EPIC")).toBe(true);
    expect(canBeChildOf("TASK", "STORY")).toBe(true);
  });

  it("allows a Bug under a Story or an Epic", () => {
    expect(canBeChildOf("BUG", "STORY")).toBe(true);
    expect(canBeChildOf("BUG", "EPIC")).toBe(true);
  });

  it("rejects invalid parents", () => {
    expect(canBeChildOf("EPIC", "STORY")).toBe(false);
    expect(canBeChildOf("TASK", "EPIC")).toBe(false);
    expect(canBeChildOf("STORY", "TASK")).toBe(false);
    expect(canBeChildOf("BUG", "TASK")).toBe(false);
    expect(canBeChildOf("TASK", "BUG")).toBe(false);
  });
});
