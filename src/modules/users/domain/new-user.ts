import { z } from "zod";
import { emailSchema } from "@/modules/auth/domain/credentials";
import { ROLES } from "@/modules/auth/domain/session";

export const newUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: z.string().min(8).max(128),
  role: z.enum(ROLES),
});

export type NewUser = z.infer<typeof newUserSchema>;
