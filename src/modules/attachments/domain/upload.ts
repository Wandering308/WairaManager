export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
/** How many leading bytes we need to sniff the type */
export const SNIFF_BYTES = 512;

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/heic",
  "application/pdf",
  "video/mp4",
  "text/plain",
] as const;
export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

const ascii = (head: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...head.subarray(start, start + length));

const startsWith = (head: Uint8Array, signature: number[]) => signature.every((byte, i) => head[i] === byte);

const HEIC_BRANDS = ["heic", "heix", "hevc", "heim", "heis", "mif1", "msf1"];

function isPrintableText(head: Uint8Array) {
  if (head.length === 0) return false;
  // Allow tab, LF, CR and anything >= 0x20 except DEL; UTF-8 multibyte bytes are >= 0x80.
  return head.every((b) => b === 9 || b === 10 || b === 13 || (b >= 0x20 && b !== 0x7f));
}

/**
 * Identifies the file from its first bytes (magic numbers). The browser-provided type and the
 * extension are never trusted, except to allow plain-text logs, which have no signature.
 */
export function detectMimeType(head: Uint8Array, fileName: string): AllowedMimeType | null {
  if (startsWith(head, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (ascii(head, 0, 4) === "GIF8") return "image/gif";
  if (ascii(head, 0, 4) === "RIFF" && ascii(head, 8, 4) === "WEBP") return "image/webp";
  if (ascii(head, 0, 5) === "%PDF-") return "application/pdf";
  if (ascii(head, 4, 4) === "ftyp") {
    return HEIC_BRANDS.includes(ascii(head, 8, 4)) ? "image/heic" : "video/mp4";
  }
  if (/\.(txt|log)$/i.test(fileName) && isPrintableText(head)) return "text/plain";
  return null;
}

const MAX_NAME_LENGTH = 120;

export function sanitizeFileName(raw: string): string {
  const base = raw.split(/[/\\]/).pop() ?? "";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/["<>:|?*]/g, "_")
    .trim();
  if (!cleaned || cleaned === "." || cleaned === "..") return "file";
  if (cleaned.length <= MAX_NAME_LENGTH) return cleaned;

  const dot = cleaned.lastIndexOf(".");
  const ext = dot > 0 && cleaned.length - dot <= 10 ? cleaned.slice(dot) : "";
  return cleaned.slice(0, MAX_NAME_LENGTH - ext.length) + ext;
}

export type UploadCheck =
  | { ok: true; mimeType: AllowedMimeType; fileName: string }
  | { ok: false; error: "EMPTY" | "TOO_LARGE" | "UNSUPPORTED_TYPE" };

export function validateUpload(file: { name: string; size: number; head: Uint8Array }): UploadCheck {
  if (file.size === 0) return { ok: false, error: "EMPTY" };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "TOO_LARGE" };
  const fileName = sanitizeFileName(file.name);
  const mimeType = detectMimeType(file.head, fileName);
  if (!mimeType) return { ok: false, error: "UNSUPPORTED_TYPE" };
  return { ok: true, mimeType, fileName };
}

/** Images and video can be shown inline; everything else is served as a download. */
export const isInlineSafe = (mime: string) => mime.startsWith("image/") || mime === "video/mp4";

export const EXTENSION: Record<AllowedMimeType, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/heic": ".heic",
  "application/pdf": ".pdf",
  "video/mp4": ".mp4",
  "text/plain": ".txt",
};
