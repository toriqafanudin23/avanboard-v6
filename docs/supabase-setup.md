# Menyiapkan Supabase (Fase 0)

Buat **dua** proyek: `avanboard-dev` (dipakai Preview dan pengembangan lokal) dan
`avanboard-prod` (Production). Region: Singapore (ap-southeast-1).

## 1. Ambil alamat koneksi
Dasbor > Connect:
- **Direct connection** (port 5432) atau Session pooler: untuk `MIGRATE_DATABASE_URL`
  (pengguna `postgres`).
- **Transaction pooler** (port 6543): untuk `DATABASE_URL` (pengguna `avan_app.<project-ref>`).
- Jangan menaruh `?sslmode=` di URL; SSL diatur di kode. Opsional: unduh sertifikat CA dari
  Settings > Database, isi `DATABASE_CA` (PEM) agar koneksi diverifikasi.

## 2. Buat role dan terapkan migrasi
```bash
psql "$MIGRATE_DATABASE_URL" -v app_password='SANDI-KUAT-BARU' -f apps/api/db/setup/roles.sql
npm run migrate
```
Lalu bentuk `DATABASE_URL` memakai `avan_app.<project-ref>` dan sandi tadi.

## 3. Periksa
- Table Editor > `rate_limits` ada, RLS "enabled".
- Dari lokal: `npm run dev`, lalu buka `http://localhost:5173/api/readyz` -> `{"ok":true}`.

## 4. Gmail (Sandi Aplikasi)
Akun Gmail khusus aplikasi, Verifikasi 2 Langkah aktif, buat Sandi Aplikasi. Isi `SMTP_USER`
(alamat Gmail), `SMTP_PASS` (sandi aplikasi 16 huruf), `SMTP_FROM` (sama dengan alamat Gmail).

## 5. Catatan jeda proyek gratis
Proyek gratis dijeda bila tidak aktif. Pekerjaan harian `cleanup` menyentuh DB tiap hari; pantau
beberapa hari pertama bahwa proyek tidak terjeda.
