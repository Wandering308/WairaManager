import { describe, expect, it } from "vitest";
import { diffTrackedFields } from "./history";

describe("diffTrackedFields", () => {
  it("returns one change per modified tracked field", () => {
    const before = { title: "Login fails", state: "NEW", assigneeId: null, priority: 2 };
    const after = { title: "Login fails", state: "ACTIVE", assigneeId: "u1", priority: 2 };

    expect(diffTrackedFields(before, after)).toEqual([
      { field: "state", oldValue: "NEW", newValue: "ACTIVE" },
      { field: "assigneeId", oldValue: null, newValue: "u1" },
    ]);
  });

  it("ignores untracked fields such as boardOrder", () => {
    expect(diffTrackedFields({ boardOrder: 1 }, { boardOrder: 2 })).toEqual([]);
  });

  it("stringifies numbers so history stays a text log", () => {
    expect(diffTrackedFields({ priority: 2 }, { priority: 1 })).toEqual([
      { field: "priority", oldValue: "2", newValue: "1" },
    ]);
  });
});
