import type { ColumnType } from 'kysely';

/** Tipe tabel. Ditulis tangan di Fase 0; bisa diganti hasil kysely-codegen nanti. */
export interface RateLimitsTable {
  key: string;
  window_start: Date;
  count: ColumnType<number, number | undefined, number>;
}

export interface Database {
  rate_limits: RateLimitsTable;
}
