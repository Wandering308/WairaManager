import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_DIMENSION,
  compressedFileName,
  fitWithin,
  isCompressibleImage,
  pickSmaller,
} from "./image-compression";

describe("isCompressibleImage", () => {
  it("accepts photos and screenshots", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp", "image/heic"]) {
      expect(isCompressibleImage(type)).toBe(true);
    }
  });

  it("leaves GIFs (may be animated) and non-images untouched", () => {
    for (const type of ["image/gif", "application/pdf", "video/mp4", "text/plain", ""]) {
      expect(isCompressibleImage(type)).toBe(false);
    }
  });
});

describe("fitWithin", () => {
  it("scales the longest side down to the limit, keeping the aspect ratio", () => {
    expect(fitWithin(4032, 3024, 1920)).toEqual({ width: 1920, height: 1440 });
    expect(fitWithin(3024, 4032, 1920)).toEqual({ width: 1440, height: 1920 });
  });

  it("never upscales", () => {
    expect(fitWithin(800, 600, 1920)).toEqual({ width: 800, height: 600 });
  });

  it("uses the default limit", () => {
    expect(Math.max(...Object.values(fitWithin(8000, 100)))).toBe(MAX_IMAGE_DIMENSION);
  });
});

describe("compressedFileName", () => {
  it("swaps the extension for .webp", () => {
    expect(compressedFileName("IMG_1234.JPG", "image/webp")).toBe("IMG_1234.webp");
    expect(compressedFileName("photo.final.png", "image/jpeg")).toBe("photo.final.jpg");
  });

  it("adds an extension when there is none", () => {
    expect(compressedFileName("image", "image/webp")).toBe("image.webp");
  });
});

describe("pickSmaller", () => {
  it("keeps the compressed version only when it is actually smaller", () => {
    expect(pickSmaller({ size: 4_000_000 }, { size: 300_000 })).toBe("compressed");
    expect(pickSmaller({ size: 40_000 }, { size: 55_000 })).toBe("original");
    expect(pickSmaller({ size: 40_000 }, null)).toBe("original");
  });
});
