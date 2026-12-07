// Jalankan migrasi: `npm run migrate`. Memakai MIGRATE_DATABASE_URL (role pemilik,
// koneksi langsung/session port 5432), BUKAN role avan_app. Tidak pernah dijalankan saat fungsi mulai.
import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';

const databaseUrl = process.env.MIGRATE_DATABASE_URL;
if (!databaseUrl) {
  console.error('MIGRATE_DATABASE_URL belum diisi.');
  process.exit(1);
}

const applied = await runner({
  databaseUrl,
  dir: fileURLToPath(new URL('../../db/migrations', import.meta.url)),
  direction: 'up',
  migrationsTable: 'pgmigrations',
  count: Infinity,
  log: (msg: string) => console.log(msg),
});
console.log(`migrasi selesai: ${applied.length} diterapkan`);
