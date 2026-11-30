import { z } from "zod";
import { LINK_TYPES, SEVERITIES, WORK_ITEM_STATES, WORK_ITEM_TYPES } from "./work-item";

// Forms send "" for empty fields. Create treats it as "not provided", update as "clear it".
const blank = (value: unknown) => typeof value === "string" && value.trim() === "";
const emptyToUndefined = (value: unknown) => (blank(value) || value === null ? undefined : value);
const emptyToNull = (value: unknown) => (blank(value) || value === undefined ? null : value);

const title = z.string().trim().min(3).max(200);
const priority = z.coerce.number().int().min(1).max(4);
const itemId = z.coerce.number().int().positive();
const text = (max: number) => z.string().trim().max(max);

const optional = <T extends z.ZodType>(schema: T) => z.preprocess(emptyToUndefined, schema.optional());
const nullable = <T extends z.ZodType>(schema: T) => z.preprocess(emptyToNull, schema.nullable());

const BUG_FIELDS = ["severity", "reproSteps", "environment"] as const;

function withoutBugFields<T extends Record<string, unknown>>(value: T): T {
  const copy = { ...value };
  for (const field of BUG_FIELDS) delete copy[field];
  return copy;
}

function dropUndefined<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

export const newWorkItemSchema = z
  .object({
    type: z.enum(WORK_ITEM_TYPES),
    title,
    description: optional(text(5000)),
    priority: optional(priority).transform((p) => p ?? 2),
    parentId: optional(itemId),
    assigneeId: optional(z.string()),
    severity: optional(z.enum(SEVERITIES)),
    reproSteps: optional(text(5000)),
    environment: optional(text(300)),
  })
  .transform((item) =>
    dropUndefined(item.type === "BUG" ? { ...item, severity: item.severity ?? "MEDIUM" } : withoutBugFields(item)),
  );

export type NewWorkItem = z.infer<typeof newWorkItemSchema>;

/** Full edit form: every field is sent, empty means "clear". The type never changes after creation. */
export const updateWorkItemSchema = z.object({
  title,
  description: nullable(text(5000)),
  state: z.enum(WORK_ITEM_STATES),
  priority,
  parentId: nullable(itemId),
  assigneeId: nullable(z.string()),
  severity: optional(z.enum(SEVERITIES)),
  reproSteps: nullable(text(5000)),
  environment: nullable(text(300)),
});

export type WorkItemUpdate = z.infer<typeof updateWorkItemSchema>;

export const newLinkSchema = z.object({
  sourceId: itemId,
  targetId: itemId,
  type: z.enum(LINK_TYPES),
});
