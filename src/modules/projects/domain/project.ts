import { z } from "zod";

export const projectKeySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9]{1,5}$/, "Key: 2-6 letters or digits, starting with a letter");

export const newProjectSchema = z.object({
  key: projectKeySchema,
  name: z.string().trim().min(2).max(80),
  description: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export type NewProject = z.infer<typeof newProjectSchema>;
