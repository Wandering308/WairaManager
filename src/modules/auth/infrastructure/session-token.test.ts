import { describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "./session-token";

const SECRET = "test-secret-with-at-least-32-characters!!";

describe("session token", () => {
  it("round-trips the session payload and exposes when it was issued", async () => {
    const before = Math.floor(Date.now() / 1000);
    const token = await signSessionToken({ userId: "u1", role: "ADMIN" }, SECRET, new Date(Date.now() + 60_000));
    const session = await verifySessionToken(token, SECRET);
    expect(session).toMatchObject({ userId: "u1", role: "ADMIN" });
    expect(session!.issuedAt).toBeGreaterThanOrEqual(before);
  });

  it("rejects an expired token", async () => {
    const token = await signSessionToken({ userId: "u1", role: "MEMBER" }, SECRET, new Date(Date.now() - 1_000));
    expect(await verifySessionToken(token, SECRET)).toBeNull();
  });

  it("rejects a token signed with another secret", async () => {
    const token = await signSessionToken(
      { userId: "u1", role: "MEMBER" },
      "another-secret-with-at-least-32-characters",
      new Date(Date.now() + 60_000),
    );
    expect(await verifySessionToken(token, SECRET)).toBeNull();
  });

  it("rejects garbage", async () => {
    expect(await verifySessionToken("not.a.jwt", SECRET)).toBeNull();
  });
});
