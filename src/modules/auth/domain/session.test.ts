import { describe, expect, it } from "vitest";
import { isSessionRevoked } from "./session";

const at = (iso: string) => new Date(iso);
const seconds = (iso: string) => Math.floor(at(iso).getTime() / 1000);

describe("isSessionRevoked", () => {
  it("keeps sessions when the password was never changed", () => {
    expect(isSessionRevoked(seconds("2026-11-29T10:00:00Z"), null)).toBe(false);
  });

  it("revokes sessions issued before the last password change", () => {
    expect(isSessionRevoked(seconds("2026-11-29T10:00:00Z"), at("2026-11-29T11:00:00Z"))).toBe(true);
  });

  it("keeps sessions issued after the change", () => {
    expect(isSessionRevoked(seconds("2026-11-29T12:00:00Z"), at("2026-11-29T11:00:00Z"))).toBe(false);
  });

  it("keeps the session created in the same second as the change (JWT iat has second precision)", () => {
    expect(isSessionRevoked(seconds("2026-11-29T11:00:00.900Z"), at("2026-11-29T11:00:00.300Z"))).toBe(false);
  });
});
