import { z } from 'zod';
import { AUTH_LIMITS, LIMITS } from './limits';

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(LIMITS.emailMax)
  .pipe(z.email());

export const lang = z.enum(['id', 'en']);

export const code = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${AUTH_LIMITS.codeLength}}$`), 'Kode harus 6 digit');

/** Token tautan: 32 byte acak, base64url (43 karakter). */
export const linkToken = z
  .string()
  .regex(/^[A-Za-z0-9_-]{43}$/, 'Token tidak valid');

export const startBody = z.object({ email, lang: lang.default('id') });
export const verifyCodeBody = z.object({ code });
export const peekLinkBody = z.object({ token: linkToken });
export const verifyLinkBody = z.object({ token: linkToken });

export type StartBody = z.infer<typeof startBody>;

export const sessionIdParams = z.object({ id: z.uuid() });
export type VerifyCodeBody = z.infer<typeof verifyCodeBody>;

/** Bentuk jawaban API; klien memvalidasi jawaban dengan skema ini. */
export const sessionUser = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string(),
});
export const userResponse = z.object({ user: sessionUser });
export const peekLinkResponse = z.object({ email: z.string() });
export type SessionUserDto = z.infer<typeof sessionUser>;
