import { z } from 'zod';

// ── Response schemas ──────────────────────────────────────────────────────────
// .strict() ensures no extra fields (e.g. password) leak through

export const UserSchema = z.object({
  id:         z.number(),
  username:   z.string(),
  email:      z.string().nullable(),
  first_name: z.string().nullable(),
  last_name:  z.string().nullable(),
  is_admin:   z.number(),
  is_active:  z.number(),
  created_at: z.string(),
  updated_at: z.string(),
}).strict();

export const ErrorSchema = z.object({
  error: z.string(),
}).strict();

export const UserListSchema = z.array(UserSchema);

export type UserResponse  = z.infer<typeof UserSchema>;
export type ErrorResponse = z.infer<typeof ErrorSchema>;
