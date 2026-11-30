import { describe, expect, it } from "vitest";
import { newProjectSchema } from "./project";

describe("newProjectSchema", () => {
  it("uppercases and trims the key", () => {
    expect(newProjectSchema.parse({ key: " res ", name: "Reservas PWA" })).toEqual({
      key: "RES",
      name: "Reservas PWA",
    });
  });

  it("accepts keys of 2 to 6 chars that start with a letter", () => {
    expect(newProjectSchema.safeParse({ key: "WF2", name: "Waira Fact" }).success).toBe(true);
    expect(newProjectSchema.safeParse({ key: "R", name: "Too short" }).success).toBe(false);
    expect(newProjectSchema.safeParse({ key: "TOOLONGX", name: "Too long" }).success).toBe(false);
    expect(newProjectSchema.safeParse({ key: "2WF", name: "Starts with digit" }).success).toBe(false);
    expect(newProjectSchema.safeParse({ key: "W-F", name: "Symbol" }).success).toBe(false);
  });

  it("turns an empty description into undefined", () => {
    expect(newProjectSchema.parse({ key: "RK", name: "Rise King", description: "  " }).description).toBeUndefined();
  });
});
