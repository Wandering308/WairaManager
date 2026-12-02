// Rules for shrinking photos in the browser before upload, so the server only stores them.
// Pure functions: the canvas work lives in infrastructure/browser-image-compressor.ts.

/** Longest side after resizing: sharp on a phone or laptop screen, a fraction of a camera photo. */
export const MAX_IMAGE_DIMENSION = 1920;
/** WebP/JPEG quality (0-1): visually close to the original at a fraction of the size. */
export const IMAGE_QUALITY = 0.8;

/** GIFs are skipped because a canvas would keep only the first frame of an animation. */
const COMPRESSIBLE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

export const isCompressibleImage = (mimeType: string) => COMPRESSIBLE_TYPES.has(mimeType);

export function fitWithin(width: number, height: number, max = MAX_IMAGE_DIMENSION) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

const EXTENSIONS: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg" };

export function compressedFileName(fileName: string, mimeType: string) {
  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  return `${base}.${EXTENSIONS[mimeType] ?? "webp"}`;
}

/** Re-encoding an already small image can make it bigger: then the original wins. */
export function pickSmaller(original: { size: number }, compressed: { size: number } | null) {
  return compressed && compressed.size < original.size ? "compressed" : "original";
}
