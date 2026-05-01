// Zod schemas for Account CRUD
import { z } from 'zod';

export const accountBaseSchema = z.object({
  name: z.string().min(1, '账号名不能为空').max(40),
  slogan: z.string().max(100).default(''),
  positioning: z.string().max(500).default(''),
  audience: z.string().max(500).default(''),
  voice: z.string().max(500).default(''),
  niches: z.array(z.string()).default([]),
  avoidList: z.array(z.string()).default([]),
  goals: z.string().max(500).default(''),
  isDefault: z.boolean().optional(),
});

export const createAccountSchema = accountBaseSchema;

export const updateAccountSchema = accountBaseSchema.partial().extend({
  id: z.string(),
});

export const accountIdSchema = z.object({
  id: z.string(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
