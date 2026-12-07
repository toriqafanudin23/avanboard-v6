import { randomUUID } from 'node:crypto';
import { AUTH_LIMITS, LIMITS } from '@avanboard/shared';
import type { Env } from '../../config/env';
import type { Db } from '../../db/index';
import { describeDevice } from '../../lib/device';
import { ipPrefix } from '../../lib/ip';
import { bufferEqual, codeHmac, randomCode, randomToken, sha256 } from '../../lib/tokens';
import { AppError } from '../../middleware/errors';
import type { Mailer } from '../mail/mailer';
import * as repo from './auth.repo';
import { buildLoginEmail, formatTimeWib, type Lang } from './loginEmail';

export interface AuthCtx {
  env: Env;
  db: Db;
  mailer: Mailer;
  now: () => Date;
}

const MIN = 60_000;
const DAY = 86_400_000;

export const SESSION_MAX_AGE_SECONDS = AUTH_LIMITS.sessionSlidingDays * 86_400;

export interface ClientInfo {
  ip: string | undefined;
  userAgent: string | undefined;
}

function clip(ua: string | undefined): string | null {
  return ua ? ua.slice(0, 200) : null;
}

export function absoluteCutoff(now: Date): Date {
  return new Date(now.getTime() - AUTH_LIMITS.sessionAbsoluteDays * DAY);
}

/**
 * Sisa detik jeda kirim ulang. Hanya berlaku bila peramban membawa cookie tantangan
 * yang masih hidup untuk email yang sama. Pihak lain tidak bisa mengunci pengguna
 * dengan permintaan berulang (rencana 11.1, tabel ancaman).
 */
export async function resendCooldownLeft(
  ctx: AuthCtx,
  cookie: { id: string; secret: string } | undefined,
  email: string,
): Promise<number> {
  if (!cookie) return 0;
  const now = ctx.now();
  const row = await repo.findLiveChallengeForBrowser(ctx.db, cookie.id, sha256(cookie.secret), now);
  if (!row || row.email !== email) return 0;
  const readyAt = row.created_at.getTime() + AUTH_LIMITS.resendCooldownSeconds * 1000;
  return Math.max(0, Math.ceil((readyAt - now.getTime()) / 1000));
}

/** Buat tantangan, kirim email. Gagal kirim -> tantangan dibuang. Kembalikan nilai cookie `lc`. */
export async function startChallenge(
  ctx: AuthCtx,
  input: { email: string; lang: Lang; client: ClientInfo },
): Promise<{ id: string; secret: string }> {
  const now = ctx.now();
  const id = randomUUID();
  const linkToken = randomToken(32);
  const code = randomCode(AUTH_LIMITS.codeLength);
  const secret = randomToken(32);

  await repo.insertChallenge(ctx.db, {
    id,
    email: input.email,
    linkTokenHash: sha256(linkToken),
    codeHash: codeHmac(ctx.env.AUTH_PEPPER, id, code),
    browserHash: sha256(secret),
    lang: input.lang,
    ipPrefix: ipPrefix(input.client.ip),
    userAgent: clip(input.client.userAgent),
    createdAt: now,
    expiresAt: new Date(now.getTime() + AUTH_LIMITS.challengeTtlMinutes * MIN),
  });

  // Alamat tautan dari APP_URL tetap, bukan dari header Host permintaan.
  const link = `${ctx.env.appUrl}/masuk/tautan#t=${linkToken}`;
  const mail = buildLoginEmail({
    lang: input.lang,
    link,
    code,
    device: describeDevice(input.client.userAgent, input.lang),
    time: formatTimeWib(now, input.lang),
  });
  try {
    await ctx.mailer.send({ to: input.email, ...mail });
  } catch (err) {
    await repo.deleteChallenge(ctx.db, id).catch(() => undefined);
    throw err;
  }
  return { id, secret };
}

export type VerifyCodeResult =
  | { ok: true; session: NewSession }
  | { ok: false; attemptsLeft: number };

/**
 * Tebakan kode. Tanpa baris dari `bumpAttempt` (salah peramban, kedaluwarsa, terpakai,
 * atau 5 tebakan habis) -> galat seragam CHALLENGE_INVALID.
 */
export async function verifyCode(
  ctx: AuthCtx,
  input: { cookie: { id: string; secret: string }; code: string; client: ClientInfo },
): Promise<VerifyCodeResult> {
  const now = ctx.now();
  const row = await repo.bumpAttempt(ctx.db, {
    id: input.cookie.id,
    browserHash: sha256(input.cookie.secret),
    now,
    maxAttempts: AUTH_LIMITS.codeMaxAttempts,
  });
  if (!row) throw challengeInvalid();

  const expected = codeHmac(ctx.env.AUTH_PEPPER, row.id, input.code);
  if (!bufferEqual(expected, row.code_hash)) {
    return { ok: false, attemptsLeft: Math.max(0, AUTH_LIMITS.codeMaxAttempts - row.attempts) };
  }
  const session = await ctx.db.transaction().execute(async (trx) => {
    const consumed = await repo.consumeById(trx, row.id, now);
    if (!consumed) return undefined; // kalah balapan dengan tautan/kode lain
    return openSession({ ...ctx, db: trx }, consumed.email, input.client);
  });
  if (!session) throw challengeInvalid();
  return { ok: true, session };
}

export async function peekLink(ctx: AuthCtx, token: string): Promise<string> {
  const row = await repo.peekByLink(ctx.db, {
    linkTokenHash: sha256(token),
    now: ctx.now(),
    maxAttempts: AUTH_LIMITS.codeMaxAttempts,
  });
  if (!row) throw linkInvalid();
  return row.email;
}

export async function verifyLink(ctx: AuthCtx, input: { token: string; client: ClientInfo }): Promise<NewSession> {
  const now = ctx.now();
  const session = await ctx.db.transaction().execute(async (trx) => {
    const consumed = await repo.consumeByLink(trx, {
      linkTokenHash: sha256(input.token),
      now,
      maxAttempts: AUTH_LIMITS.codeMaxAttempts,
    });
    if (!consumed) return undefined;
    return openSession({ ...ctx, db: trx }, consumed.email, input.client);
  });
  if (!session) throw linkInvalid();
  return session;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export interface NewSession {
  token: string;
  user: SessionUser;
}

/**
 * Cari pengguna menurut email; bila belum ada, buat (email sudah terbukti).
 * Token sesi baru SELALU dibuat (tidak ada fiksasi sesi); di DB hanya sha256-nya.
 * `ctx.db` boleh transaksi.
 */
async function openSession(ctx: AuthCtx, email: string, client: ClientInfo): Promise<NewSession> {
  const now = ctx.now();
  let user = await repo.findUserByEmail(ctx.db, email);
  if (!user) {
    const name = (email.split('@')[0] ?? email).slice(0, LIMITS.nameMax) || 'Pengguna';
    await repo.insertUserIfAbsent(ctx.db, { email, name, now });
    user = await repo.findUserByEmail(ctx.db, email);
  }
  if (!user) throw new AppError(500, 'INTERNAL', 'Terjadi kesalahan di server.');
  if (user.deleted_at) throw new AppError(403, 'ACCOUNT_DELETED', 'Akun ini sudah dihapus.');

  const token = randomToken(32);
  await repo.insertSession(ctx.db, {
    userId: user.id,
    tokenHash: sha256(token),
    userAgent: clip(client.userAgent),
    ipPrefix: ipPrefix(client.ip),
    now,
    expiresAt: new Date(now.getTime() + AUTH_LIMITS.sessionSlidingDays * DAY),
  });
  return { token, user: { id: user.id, email: user.email, name: user.name } };
}

export interface AuthContext {
  sessionId: string;
  user: SessionUser & { createdAt: Date };
  /** Berisi nilai bila masa berlaku sesi baru saja diperpanjang (cookie perlu disegarkan). */
  renewedMaxAgeSeconds?: number;
}

/** Sesi dari token cookie, dengan kedaluwarsa geser (30 hari) dan batas mutlak (90 hari). */
export async function authenticate(ctx: AuthCtx, token: string): Promise<AuthContext | undefined> {
  const now = ctx.now();
  const row = await repo.findSessionByTokenHash(ctx.db, sha256(token), now, absoluteCutoff(now));
  if (!row) return undefined;

  const result: AuthContext = {
    sessionId: row.session_id,
    user: { id: row.user_id, email: row.email, name: row.name, createdAt: row.user_created_at },
  };
  const stale = now.getTime() - row.last_seen_at.getTime() > AUTH_LIMITS.sessionTouchMinutes * MIN;
  if (stale) {
    const hardEnd = row.session_created_at.getTime() + AUTH_LIMITS.sessionAbsoluteDays * DAY;
    const next = Math.min(now.getTime() + AUTH_LIMITS.sessionSlidingDays * DAY, hardEnd);
    await repo.touchSession(ctx.db, row.session_id, now, new Date(next));
    result.renewedMaxAgeSeconds = Math.max(0, Math.floor((next - now.getTime()) / 1000));
  }
  return result;
}

function challengeInvalid(): AppError {
  return new AppError(401, 'CHALLENGE_INVALID', 'Kode tidak berlaku lagi. Minta kode baru.');
}

function linkInvalid(): AppError {
  return new AppError(410, 'LINK_INVALID', 'Tautan sudah dipakai atau kedaluwarsa. Minta tautan baru.');
}
