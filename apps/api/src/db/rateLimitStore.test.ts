import { afterAll, describe, expect, it } from 'vitest';
import { testEnv } from '../test/helpers';
import { createDb } from './index';
import { deleteOldRateLimits, pgRateLimitStore } from './rateLimitStore';

// Butuh Postgres sungguhan dengan migrasi diterapkan (CI mengisi TEST_DATABASE_URL).
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('pgRateLimitStore (Postgres sungguhan)', () => {
  const db = createDb(testEnv({ DATABASE_URL: url }));
  const store = pgRateLimitStore(db);
  const key = `test:${Date.now()}:${Math.random()}`;
  afterAll(async () => {
    await db.deleteFrom('rate_limits').where('key', '=', key).execute();
    await db.destroy();
  });

  it('menghitung naik per jendela, jendela baru mulai dari 1', async () => {
    const w1 = new Date('2026-01-01T00:00:00Z');
    const w2 = new Date('2026-01-01T00:01:00Z');
    expect(await store.hit(key, w1)).toBe(1);
    expect(await store.hit(key, w1)).toBe(2);
    expect(await store.hit(key, w1)).toBe(3);
    expect(await store.hit(key, w2)).toBe(1);
  });

  it('serentak: 20 permintaan menghasilkan hitungan 1..20 tanpa lompatan', async () => {
    const w = new Date('2026-01-02T00:00:00Z');
    const counts = await Promise.all(Array.from({ length: 20 }, () => store.hit(key, w)));
    expect([...counts].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it('pembersihan menghapus baris lama', async () => {
    const deleted = await deleteOldRateLimits(db, new Date('2027-01-01T00:00:00Z'));
    expect(deleted).toBeGreaterThanOrEqual(2);
  });
});
