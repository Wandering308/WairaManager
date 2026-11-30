import { describe, expect, it } from "vitest";
import { newUserSchema } from "./new-user";

describe("newUserSchema", () => {
  it("accepts a valid member and normalizes the email", () => {
    const parsed = newUserSchema.parse({ name: " Ana ", email: "ANA@Waira.dev", password: "longpassword", role: "MEMBER" });
    expect(parsed).toEqual({ name: "Ana", email: "ana@waira.dev", password: "longpassword", role: "MEMBER" });
  });

  it("requires passwords of at least 8 characters", () => {
    expect(newUserSchema.safeParse({ name: "Ana", email: "ana@waira.dev", password: "short", role: "MEMBER" }).success).toBe(false);
  });

  it("rejects unknown roles", () => {
    expect(newUserSchema.safeParse({ name: "Ana", email: "ana@waira.dev", password: "longpassword", role: "ROOT" }).success).toBe(false);
  });
});
