import { describe, expect, it } from "vitest";
import { detectMimeType, MAX_UPLOAD_BYTES, sanitizeFileName, validateUpload } from "./upload";

const bytes = (...values: (number | string)[]) =>
  new Uint8Array(values.flatMap((v) => (typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v])));

const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0);
const PNG = bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0);
const PDF = bytes("%PDF-1.7", 0, 0, 0, 0);
const WEBP = bytes("RIFF", 0, 0, 0, 0, "WEBP");
const HEIC = bytes(0, 0, 0, 0x18, "ftypheic");
const MP4 = bytes(0, 0, 0, 0x18, "ftypisom");
const SVG = bytes('<svg xmlns="http://www.w3.org/2000/svg">');
const EXE = bytes("MZ", 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0);

describe("detectMimeType", () => {
  it.each([
    ["jpeg", JPEG, "image/jpeg"],
    ["png", PNG, "image/png"],
    ["pdf", PDF, "application/pdf"],
    ["webp", WEBP, "image/webp"],
    ["heic (iPhone photos)", HEIC, "image/heic"],
    ["mp4 (screen recordings)", MP4, "video/mp4"],
  ])("recognizes %s by its bytes", (_name, head, mime) => {
    expect(detectMimeType(head, "whatever.bin")).toBe(mime);
  });

  it("accepts plain text logs only with a .txt/.log name and printable content", () => {
    expect(detectMimeType(bytes("ERROR at line 3\n"), "app.log")).toBe("text/plain");
    expect(detectMimeType(bytes("ERROR at line 3\n"), "app.html")).toBeNull();
  });

  it("rejects SVG and executables, whatever the file name says", () => {
    expect(detectMimeType(SVG, "photo.png")).toBeNull();
    expect(detectMimeType(EXE, "photo.jpg")).toBeNull();
  });
});

describe("sanitizeFileName", () => {
  it("strips paths, control characters and dangerous symbols", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFileName("C:\\Users\\me\\shot 1.png")).toBe("shot 1.png");
    expect(sanitizeFileName('bad"\u0000name<>.png')).toBe("bad_name__.png");
  });

  it("falls back to 'file' and caps the length", () => {
    expect(sanitizeFileName("   ")).toBe("file");
    expect(sanitizeFileName(`${"a".repeat(300)}.png`).length).toBeLessThanOrEqual(120);
    expect(sanitizeFileName(`${"a".repeat(300)}.png`).endsWith(".png")).toBe(true);
  });
});

describe("validateUpload", () => {
  it("returns the detected type and clean name", () => {
    expect(validateUpload({ name: "screen.png", size: 2048, head: PNG })).toEqual({
      ok: true,
      mimeType: "image/png",
      fileName: "screen.png",
    });
  });

  it("rejects empty, oversized and unsupported files", () => {
    expect(validateUpload({ name: "a.png", size: 0, head: new Uint8Array() })).toEqual({ ok: false, error: "EMPTY" });
    expect(validateUpload({ name: "a.png", size: MAX_UPLOAD_BYTES + 1, head: PNG })).toEqual({ ok: false, error: "TOO_LARGE" });
    expect(validateUpload({ name: "a.exe", size: 10, head: EXE })).toEqual({ ok: false, error: "UNSUPPORTED_TYPE" });
  });
});
