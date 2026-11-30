import { describe, expect, it } from "vitest";
import { newWorkItemSchema, updateWorkItemSchema } from "./work-item-input";

describe("newWorkItemSchema", () => {
  it("parses form strings: priority to number, empty optionals to undefined", () => {
    const parsed = newWorkItemSchema.parse({
      type: "STORY",
      title: "  Booking flow  ",
      description: "",
      priority: "1",
      parentId: "",
      assigneeId: "",
    });
    expect(parsed).toEqual({ type: "STORY", title: "Booking flow", priority: 1 });
  });

  it("defaults a bug's severity to MEDIUM and keeps bug fields", () => {
    const parsed = newWorkItemSchema.parse({
      type: "BUG",
      title: "Crash on login",
      reproSteps: "1. Open app",
      environment: "Android 15",
      parentId: "12",
    });
    expect(parsed).toMatchObject({ severity: "MEDIUM", reproSteps: "1. Open app", environment: "Android 15", parentId: 12 });
  });

  it("drops bug-only fields from non-bug items", () => {
    const parsed = newWorkItemSchema.parse({ type: "TASK", title: "Write tests", severity: "HIGH", reproSteps: "x" });
    expect(parsed).not.toHaveProperty("severity");
    expect(parsed).not.toHaveProperty("reproSteps");
  });

  it("rejects short titles, unknown types and out-of-range priority", () => {
    expect(newWorkItemSchema.safeParse({ type: "STORY", title: "ab" }).success).toBe(false);
    expect(newWorkItemSchema.safeParse({ type: "FEATURE", title: "Valid title" }).success).toBe(false);
    expect(newWorkItemSchema.safeParse({ type: "TASK", title: "Valid title", priority: "5" }).success).toBe(false);
  });
});

describe("updateWorkItemSchema", () => {
  it("turns empty strings into null so fields can be cleared", () => {
    const parsed = updateWorkItemSchema.parse({
      title: "Booking flow",
      description: "",
      state: "ACTIVE",
      priority: "3",
      parentId: "",
      assigneeId: "",
    });
    expect(parsed).toMatchObject({ description: null, parentId: null, assigneeId: null, state: "ACTIVE", priority: 3 });
  });

  it("rejects unknown states", () => {
    expect(updateWorkItemSchema.safeParse({ title: "Valid title", state: "DONE", priority: "2" }).success).toBe(false);
  });
});
