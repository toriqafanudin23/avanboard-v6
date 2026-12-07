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
