import type { ColumnType, Generated } from 'kysely';

/** Tipe tabel. Ditulis tangan; bisa diganti hasil kysely-codegen nanti. */
export interface RateLimitsTable {
  key: string;
  window_start: Date;
  count: ColumnType<number, number | undefined, number>;
}

type Nullable<T> = ColumnType<T | null, T | null | undefined, T | null>;

export interface UsersTable {
  id: Generated<string>;
  email: string;
  name: string;
  email_verified_at: Generated<Date>;
  created_at: Generated<Date>;
  deleted_at: Nullable<Date>;
}

export interface LoginChallengesTable {
  id: string; // dibuat di aplikasi: HMAC kode memakai id ini
  email: string;
  link_token_hash: Buffer;
  code_hash: Buffer;
  browser_hash: Buffer;
  attempts: ColumnType<number, number | undefined, number>;
  lang: 'id' | 'en';
  ip_prefix: Nullable<string>;
  user_agent: Nullable<string>;
  created_at: ColumnType<Date, Date | undefined, never>;
  expires_at: Date;
  consumed_at: Nullable<Date>;
}

export interface SessionsTable {
  id: Generated<string>;
  user_id: string;
  token_hash: Buffer;
  user_agent: Nullable<string>;
  ip_prefix: Nullable<string>;
  created_at: ColumnType<Date, Date | undefined, never>;
  last_seen_at: ColumnType<Date, Date | undefined, Date>;
  expires_at: ColumnType<Date, Date, Date>;
}

export interface Database {
  rate_limits: RateLimitsTable;
  users: UsersTable;
  login_challenges: LoginChallengesTable;
  sessions: SessionsTable;
}
