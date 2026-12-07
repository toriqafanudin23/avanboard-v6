import type { RateLimitStore } from '../middleware/rateLimit';
import type { Db } from './index';

/** Penghitung jendela tetap di Postgres: satu pernyataan atomik (rencana 9.5). */
export function pgRateLimitStore(db: Db): RateLimitStore {
  return {
    async hit(key, windowStart) {
      const row = await db
        .insertInto('rate_limits')
        .values({ key, window_start: windowStart, count: 1 })
        .onConflict((oc) =>
          oc.columns(['key', 'window_start']).doUpdateSet((eb) => ({
            count: eb('rate_limits.count', '+', 1),
          })),
        )
        .returning('count')
        .executeTakeFirstOrThrow();
      return row.count;
    },
  };
}

/** Hapus baris penghitung lama. Kembalikan jumlah baris terhapus. */
export async function deleteOldRateLimits(db: Db, olderThan: Date): Promise<number> {
  const res = await db.deleteFrom('rate_limits').where('window_start', '<', olderThan).executeTakeFirst();
  return Number(res.numDeletedRows);
}
