import { describe, expect, it } from "vitest";
import { commentBodySchema, splitItemRefs } from "./comment";

describe("commentBodySchema", () => {
  it("trims the body and keeps inner line breaks", () => {
    expect(commentBodySchema.parse("  line one\nline two  ")).toBe("line one\nline two");
  });

  it("rejects empty and overly long comments", () => {
    expect(commentBodySchema.safeParse("   ").success).toBe(false);
    expect(commentBodySchema.safeParse("a".repeat(5001)).success).toBe(false);
  });
});

describe("splitItemRefs", () => {
  it("turns #123 into item references", () => {
    expect(splitItemRefs("Fixed in #12, see also #7.")).toEqual([
      { text: "Fixed in " },
      { ref: 12 },
      { text: ", see also " },
      { ref: 7 },
      { text: "." },
    ]);
  });

  it("ignores # inside words, colors and anchors", () => {
    expect(splitItemRefs("color#123 and C# and #abc")).toEqual([{ text: "color#123 and C# and #abc" }]);
  });

  it("returns plain text when there are no references", () => {
    expect(splitItemRefs("All good")).toEqual([{ text: "All good" }]);
  });
});
