import type { NextRequest } from "next/server";
import { isInlineSafe } from "@/modules/attachments/domain/upload";
import { attachmentStorage, findAttachmentForDownload } from "@/modules/attachments/infrastructure/attachment-repository";
import { getCurrentUser } from "@/modules/auth/infrastructure/dal";

/** Serves an attachment only to signed-in, active users. Files are never public. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/attachments/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await ctx.params;
  const attachment = await findAttachmentForDownload(id);
  if (!attachment) return new Response("Not found", { status: 404 });

  let bytes: Buffer;
  try {
    bytes = await attachmentStorage.read(attachment.storageKey);
  } catch {
    return new Response("File missing", { status: 404 });
  }

  const disposition = isInlineSafe(attachment.mimeType) ? "inline" : "attachment";
  const asciiName = attachment.fileName.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Length": String(bytes.length),
      "Content-Disposition": `${disposition}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(attachment.fileName)}`,
      // Never let the browser reinterpret the bytes, and never run anything from them
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
