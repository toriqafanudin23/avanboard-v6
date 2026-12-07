import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { Env } from '../config/env';
import type { Database } from './types';

export type Db = Kysely<Database>;

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function sslFor(env: Pick<Env, 'DATABASE_URL' | 'DATABASE_CA'>): pg.PoolConfig['ssl'] {
  const host = new URL(env.DATABASE_URL).hostname;
  if (LOCAL_HOSTS.has(host)) return false;
  // Dengan CA Supabase: sertifikat diverifikasi. Tanpa CA: terenkripsi tapi tidak diverifikasi.
  return env.DATABASE_CA ? { ca: env.DATABASE_CA, rejectUnauthorized: true } : { rejectUnauthorized: false };
}

/**
 * Pool kecil per instance (transaction pooler Supabase, port 6543).
 * Jangan taruh ?sslmode= di URL: ssl diatur di sini.
 */
export function createDb(
  env: Pick<Env, 'DATABASE_URL' | 'DATABASE_CA' | 'DATABASE_POOL_MAX'>,
): Db {
  const pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: env.DATABASE_POOL_MAX,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
    ssl: sslFor(env),
  });
  return new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });
}
