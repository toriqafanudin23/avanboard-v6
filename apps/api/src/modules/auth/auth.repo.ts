import { sql, type Kysely } from 'kysely';
import type { Database } from '../../db/types';

/** Kueri Kysely untuk tantangan, pengguna, sesi. Semua waktu datang dari pemanggil (`now`). */
type Q = Kysely<Database>; // Transaction juga lolos

export interface NewChallenge {
  id: string;
  email: string;
  linkTokenHash: Buffer;
  codeHash: Buffer;
  browserHash: Buffer;
  lang: 'id' | 'en';
  ipPrefix: string | null;
  userAgent: string | null;
  createdAt: Date;
  expiresAt: Date;
}

export async function insertChallenge(q: Q, c: NewChallenge): Promise<void> {
  await q
    .insertInto('login_challenges')
    .values({
      id: c.id,
      email: c.email,
      link_token_hash: c.linkTokenHash,
      code_hash: c.codeHash,
      browser_hash: c.browserHash,
      lang: c.lang,
      ip_prefix: c.ipPrefix,
      user_agent: c.userAgent,
      created_at: c.createdAt,
      expires_at: c.expiresAt,
    })
    .execute();
}

export async function deleteChallenge(q: Q, id: string): Promise<void> {
  await q.deleteFrom('login_challenges').where('id', '=', id).execute();
}

/** Untuk jeda kirim ulang: tantangan milik peramban ini yang masih hidup. */
export async function findLiveChallengeForBrowser(q: Q, id: string, browserHash: Buffer, now: Date) {
  return q
    .selectFrom('login_challenges')
    .select(['email', 'created_at'])
    .where('id', '=', id)
    .where('browser_hash', '=', browserHash)
    .where('consumed_at', 'is', null)
    .where('expires_at', '>', now)
    .executeTakeFirst();
}

/**
 * Satu tebakan kode: naikkan `attempts` secara atomik dan kembalikan baris HANYA bila
 * tantangan masih boleh ditebak (cocok peramban, belum terpakai, belum kedaluwarsa,
 * tebakan < maks). Tebakan serentak tidak bisa melewati batas.
 */
export async function bumpAttempt(q: Q, a: { id: string; browserHash: Buffer; now: Date; maxAttempts: number }) {
  return q
    .updateTable('login_challenges')
    .set((eb) => ({ attempts: eb('attempts', '+', 1) }))
    .where('id', '=', a.id)
    .where('browser_hash', '=', a.browserHash)
    .where('consumed_at', 'is', null)
    .where('expires_at', '>', a.now)
    .where('attempts', '<', a.maxAttempts)
    .returning(['id', 'email', 'code_hash', 'attempts'])
    .executeTakeFirst();
}

/** Tandai terpakai hanya bila belum terpakai (sekali pakai, aman serentak). */
export async function consumeById(q: Q, id: string, now: Date): Promise<{ email: string; lang: 'id' | 'en' } | undefined> {
  return q
    .updateTable('login_challenges')
    .set({ consumed_at: now })
    .where('id', '=', id)
    .where('consumed_at', 'is', null)
    .where('expires_at', '>', now)
    .returning(['email', 'lang'])
    .executeTakeFirst();
}

export async function consumeByLink(q: Q, a: { linkTokenHash: Buffer; now: Date; maxAttempts: number }) {
  return q
    .updateTable('login_challenges')
    .set({ consumed_at: a.now })
    .where('link_token_hash', '=', a.linkTokenHash)
    .where('consumed_at', 'is', null)
    .where('expires_at', '>', a.now)
    .where('attempts', '<', a.maxAttempts)
    .returning(['email', 'lang'])
    .executeTakeFirst();
}

/** Hanya membaca: tidak menandai terpakai. */
export async function peekByLink(q: Q, a: { linkTokenHash: Buffer; now: Date; maxAttempts: number }) {
  return q
    .selectFrom('login_challenges')
    .select(['email'])
    .where('link_token_hash', '=', a.linkTokenHash)
    .where('consumed_at', 'is', null)
    .where('expires_at', '>', a.now)
    .where('attempts', '<', a.maxAttempts)
    .executeTakeFirst();
}

export async function findUserByEmail(q: Q, email: string) {
  return q
    .selectFrom('users')
    .select(['id', 'email', 'name', 'created_at', 'deleted_at'])
    .where(sql<string>`lower(email)`, '=', email.toLowerCase())
    .executeTakeFirst();
}

/** Buat bila belum ada; dua permintaan serentak tidak saling bentrok. */
export async function insertUserIfAbsent(q: Q, u: { email: string; name: string; now: Date }): Promise<void> {
  await q
    .insertInto('users')
    .values({ email: u.email, name: u.name, email_verified_at: u.now, created_at: u.now })
    .onConflict((oc) => oc.expression(sql`lower(email)`).doNothing())
    .execute();
}

export async function insertSession(
  q: Q,
  s: { userId: string; tokenHash: Buffer; userAgent: string | null; ipPrefix: string | null; now: Date; expiresAt: Date },
) {
  return q
    .insertInto('sessions')
    .values({
      user_id: s.userId,
      token_hash: s.tokenHash,
      user_agent: s.userAgent,
      ip_prefix: s.ipPrefix,
      created_at: s.now,
      last_seen_at: s.now,
      expires_at: s.expiresAt,
    })
    .returning(['id'])
    .executeTakeFirstOrThrow();
}

/** Sesi yang sah (belum kedaluwarsa geser/mutlak, pengguna belum dihapus), beserta pemiliknya. */
export async function findSessionByTokenHash(q: Q, tokenHash: Buffer, now: Date, absoluteCutoff: Date) {
  return q
    .selectFrom('sessions')
    .innerJoin('users', 'users.id', 'sessions.user_id')
    .select([
      'sessions.id as session_id',
      'sessions.created_at as session_created_at',
      'sessions.last_seen_at',
      'sessions.expires_at',
      'users.id as user_id',
      'users.email',
      'users.name',
      'users.created_at as user_created_at',
    ])
    .where('sessions.token_hash', '=', tokenHash)
    .where('sessions.expires_at', '>', now)
    .where('sessions.created_at', '>', absoluteCutoff)
    .where('users.deleted_at', 'is', null)
    .executeTakeFirst();
}

export async function touchSession(q: Q, id: string, now: Date, expiresAt: Date): Promise<void> {
  await q.updateTable('sessions').set({ last_seen_at: now, expires_at: expiresAt }).where('id', '=', id).execute();
}

export async function deleteSessionByHash(q: Q, tokenHash: Buffer): Promise<void> {
  await q.deleteFrom('sessions').where('token_hash', '=', tokenHash).execute();
}

export async function listSessions(q: Q, userId: string, now: Date, absoluteCutoff: Date) {
  return q
    .selectFrom('sessions')
    .select(['id', 'user_agent', 'ip_prefix', 'created_at', 'last_seen_at', 'expires_at'])
    .where('user_id', '=', userId)
    .where('expires_at', '>', now)
    .where('created_at', '>', absoluteCutoff)
    .orderBy('last_seen_at', 'desc')
    .execute();
}

/** Hanya sesi milik pengguna itu. Kembalikan true bila ada yang terhapus. */
export async function deleteSessionById(q: Q, userId: string, id: string): Promise<boolean> {
  const res = await q.deleteFrom('sessions').where('id', '=', id).where('user_id', '=', userId).executeTakeFirst();
  return Number(res.numDeletedRows) > 0;
}

/** Pembersihan harian. */
export async function deleteExpiredAuth(q: Q, now: Date, absoluteCutoff: Date) {
  const ch = await q.deleteFrom('login_challenges').where('expires_at', '<', now).executeTakeFirst();
  const se = await q
    .deleteFrom('sessions')
    .where((eb) => eb.or([eb('expires_at', '<', now), eb('created_at', '<', absoluteCutoff)]))
    .executeTakeFirst();
  return { challengesDeleted: Number(ch.numDeletedRows), sessionsDeleted: Number(se.numDeletedRows) };
}
