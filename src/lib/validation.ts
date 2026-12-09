import { z } from 'zod';
import { REPORT_REASONS } from '../data/reports.ts';

export type ErrorCode =
  | 'required' | 'emailInvalid' | 'passwordShort' | 'passwordLong'
  | 'usernameInvalid' | 'nameTooLong' | 'bioTooLong' | 'urlInvalid' | 'handleInvalid'
  | 'bodyShort' | 'bodyLong' | 'captionLong' | 'modelInvalid'
  | 'imageRequired' | 'imageType' | 'imageSize' | 'detailsLong' | 'commentLong';

const CODES = new Set<string>([
  'required', 'emailInvalid', 'passwordShort', 'passwordLong',
  'usernameInvalid', 'nameTooLong', 'bioTooLong', 'urlInvalid', 'handleInvalid',
  'bodyShort', 'bodyLong', 'captionLong', 'modelInvalid', 'imageRequired', 'imageType', 'imageSize', 'detailsLong', 'commentLong',
]);

const USERNAME = /^[a-z0-9_]{3,20}$/;
const HANDLE = /^@?[A-Za-z0-9_.]{1,32}$/;
const URL_RE = /^https?:\/\/[^\s]+\.[^\s]+$/i;

const email = z.string().trim().min(1, 'required').max(254, 'emailInvalid').email('emailInvalid');
const newPassword = z.string().min(8, 'passwordShort').max(72, 'passwordLong');
const displayName = z.string().trim().min(1, 'required').max(50, 'nameTooLong');
const username = z.string().trim().toLowerCase().regex(USERNAME, 'usernameInvalid');
const optionalUrl = z.string().trim().max(100, 'urlInvalid').refine((v) => v === '' || URL_RE.test(v), 'urlInvalid');
const optionalHandle = z
  .string()
  .trim()
  .max(33, 'handleInvalid')
  .refine((v) => v === '' || HANDLE.test(v), 'handleInvalid')
  .transform((v) => v.replace(/^@/, ''));

export const signInSchema = z.object({ email, password: z.string().min(1, 'required') });
export const signUpSchema = z.object({ email, password: newPassword, displayName, username });
export const resetRequestSchema = z.object({ email });
export const newPasswordSchema = z.object({ password: newPassword });
export const profileSchema = z.object({
  displayName,
  username,
  bio: z.string().trim().max(280, 'bioTooLong'),
  website: optionalUrl,
  telegram: optionalHandle,
  instagram: optionalHandle,
});

export const postSchema = z.object({
  body: z.string().trim().min(30, 'bodyShort').max(4000, 'bodyLong'),
  caption: z.string().trim().max(300, 'captionLong'),
  model: z.string().trim().min(1, 'modelInvalid').max(40, 'modelInvalid'),
  categoryId: z.string().min(1, 'required'),
});

export const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(500, 'detailsLong'),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, 'required').max(500, 'commentLong'),
});

export type Validation<S extends z.ZodTypeAny> =
  | { ok: true; data: z.output<S> }
  | { ok: false; errors: Record<string, ErrorCode> };

/** Runs a schema and returns the first error code per field. */
export function validate<S extends z.ZodTypeAny>(schema: S, input: unknown): Validation<S> {
  const r = schema.safeParse(input);
  if (r.success) return { ok: true, data: r.data };
  const errors: Record<string, ErrorCode> = {};
  for (const issue of r.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) errors[key] = (CODES.has(issue.message) ? issue.message : 'required') as ErrorCode;
  }
  return { ok: false, errors };
}

/** Turns error codes into display text using a translated message table. */
export function fieldErrors(errors: Record<string, string>, messages: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(errors).map(([k, c]) => [k, messages[c] ?? messages.required]));
}
