import type { Messages } from '@/i18n';
import { ApiError } from '@/lib/api';

/** Ubah galat API menjadi teks ramah. Kode stabil dari server, bukan pesannya. */
export function authErrorText(t: Messages, err: unknown): string {
  const e = t.auth.errors;
  if (!(err instanceof ApiError)) return e.generic;
  switch (err.code) {
    case 'NETWORK':
      return e.network;
    case 'VALIDATION':
      return e.invalidEmail;
    case 'INVALID_CODE':
      return e.invalidCode(err.extra.attemptsLeft ?? 0);
    case 'CHALLENGE_INVALID':
      return e.challengeInvalid;
    case 'NO_CHALLENGE':
      return e.noChallenge;
    case 'RATE_LIMITED':
      return e.rateLimited;
    case 'RESEND_COOLDOWN':
      return e.cooldown;
    case 'MAIL_FAILED':
    case 'MAIL_NOT_CONFIGURED':
      return e.mail;
    default:
      return e.generic;
  }
}
