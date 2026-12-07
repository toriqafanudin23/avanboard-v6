import type { Response } from 'express';
import type { Env } from '../../config/env';

export interface CookieNames {
  challenge: string;
  session: string;
}

/**
 * Cookie `__Host-` mensyaratkan Secure. Di development (http) dipakai nama cadangan
 * tanpa awalan, hanya saat NODE_ENV=development (rencana 11.2).
 */
export function cookieNames(env: Pick<Env, 'NODE_ENV'>): CookieNames {
  return env.NODE_ENV === 'development'
    ? { challenge: 'lc', session: 'sid' }
    : { challenge: '__Host-lc', session: '__Host-sid' };
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

export interface CookieOptions {
  maxAgeSeconds: number;
  secure: boolean;
}

/** Nilai cookie kita hanya base64url, UUID, dan titik: aman tanpa pengodean. */
export function setCookie(res: Response, name: string, value: string, opts: CookieOptions): void {
  const parts = [`${name}=${value}`, 'HttpOnly', 'SameSite=Lax', 'Path=/', `Max-Age=${opts.maxAgeSeconds}`];
  if (opts.secure) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

export function clearCookie(res: Response, name: string, secure: boolean): void {
  setCookie(res, name, '', { maxAgeSeconds: 0, secure });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SECRET_RE = /^[A-Za-z0-9_-]{43}$/;

export interface ChallengeCookie {
  id: string;
  secret: string;
}

/** Cookie tantangan: `<id>.<rahasia peramban>`. Bentuk salah -> undefined. */
export function parseChallengeCookie(value: string | undefined): ChallengeCookie | undefined {
  if (!value) return undefined;
  const [id, secret, extra] = value.split('.');
  if (extra !== undefined || !id || !secret) return undefined;
  if (!UUID_RE.test(id) || !SECRET_RE.test(secret)) return undefined;
  return { id: id.toLowerCase(), secret };
}

export function formatChallengeCookie(c: ChallengeCookie): string {
  return `${c.id}.${c.secret}`;
}
