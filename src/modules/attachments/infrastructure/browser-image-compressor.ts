// Browser-only adapter: resizes and re-encodes photos with a canvas before upload, so the server
// stores small files and does no image work itself. Re-encoding also drops EXIF metadata (GPS).
// Any failure (format the browser cannot decode, e.g. HEIC outside Safari) keeps the original.
import {
  IMAGE_QUALITY,
  compressedFileName,
  fitWithin,
  isCompressibleImage,
  pickSmaller,
} from "../domain/image-compression";

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, IMAGE_QUALITY));

async function encode(canvas: HTMLCanvasElement) {
  // Browsers that cannot encode WebP silently return a PNG: fall back to JPEG instead.
  const webp = await toBlob(canvas, "image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await toBlob(canvas, "image/jpeg");
  return jpeg?.type === "image/jpeg" ? jpeg : null;
}

export async function compressImage(file: File): Promise<File> {
  if (!isCompressibleImage(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await encode(canvas);
    if (pickSmaller(file, blob) === "original" || !blob) return file;
    return new File([blob], compressedFileName(file.name, blob.type), {
      type: blob.type,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  }
}

export const compressImages = (files: Iterable<File>) => Promise.all(Array.from(files, compressImage));
