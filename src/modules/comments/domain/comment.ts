import { z } from "zod";

export const MAX_COMMENT_LENGTH = 5000;

export const commentBodySchema = z.string().trim().min(1).max(MAX_COMMENT_LENGTH);

export type CommentSegment = { text: string } | { ref: number };

// "#123" as a standalone token: not glued to a word ("color#123") and not followed by letters ("#12abc").
const ITEM_REF = /(?<![\w#&])#(\d{1,9})\b/g;

/** Splits plain text so the UI can render "#123" as links without ever injecting HTML. */
export function splitItemRefs(body: string): CommentSegment[] {
  const segments: CommentSegment[] = [];
  let last = 0;
  for (const match of body.matchAll(ITEM_REF)) {
    if (match.index > last) segments.push({ text: body.slice(last, match.index) });
    segments.push({ ref: Number(match[1]) });
    last = match.index + match[0].length;
  }
  if (last < body.length || segments.length === 0) segments.push({ text: body.slice(last) });
  return segments;
}
