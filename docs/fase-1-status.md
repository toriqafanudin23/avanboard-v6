# Fase 1: status (bagian API)

Selesai di kode: tabel `users`, `login_challenges`, `sessions` (migrasi `002_auth.sql`; `rate_limits` dari Fase 0),
endpoint `/api/auth/{start,verify-code,peek-link,verify-link,logout,me,sessions}`, `DELETE /api/auth/sessions/:id`,
email masuk id/en, pembersihan harian untuk tantangan dan sesi.

Belum: halaman `/masuk` dan `/masuk/tautan`, penjaga rute di web, `PATCH/DELETE /auth/me`, Playwright, uji tiga penyedia email.

## Keputusan yang menyimpang atau menambah rencana
- **Jeda 60 detik** hanya berlaku bila peramban membawa cookie `lc` hidup untuk email yang sama.
  Jeda per email untuk semua orang akan membiarkan pihak lain mengunci pengguna (tabel ancaman 11.1).
- **5 tebakan salah mematikan tantangan seluruhnya**, termasuk tautannya.
- `verify-link` dan `peek-link` menjawab `410 LINK_INVALID` untuk tautan tak dikenal, terpakai, atau kedaluwarsa.
- Batas per IP tambahan: `verify-code` 30/jam, `verify-link` 30/jam, `peek-link` 60/jam (`AUTH_LIMITS`).
- Sesi diperpanjang paling sering sekali per jam (hemat tulis DB).
- Jam diambil dari aplikasi (`Deps.now`), bukan `now()` DB, supaya kedaluwarsa bisa dites.

## Cara uji
```bash
npm run migrate            # terapkan 002
export TEST_DATABASE_URL=postgresql://avan_app:...@127.0.0.1:5432/avan
npm test                   # tes auth Postgres aktif bila TEST_DATABASE_URL diisi
```

---

# Fase 1: bagian web

Selesai di kode: `/masuk` (email -> kode 6 digit, hitung mundur kirim ulang, tempel, `one-time-code`),
`/masuk/tautan` (konfirmasi "Masuk sebagai x?" sebelum token dipakai), `AuthProvider`, penjaga rute `RequireAuth`
(`/dashboard` sementara), i18n id/en, pemanggil API dengan validasi skema shared (`lib/api.ts`).

## Keputusan
- Sesi dimuat lewat `ensure()` hanya di `/masuk` dan rute terjaga. Landing **tidak** memanggil `/auth/me`
  (menghindari 401 di konsol tiap kunjungan).
- `?next=` hanya menerima jalur dalam aplikasi (`safeNext`), bukan `//host` atau `/masuk`.
- Tanpa TanStack Query dulu: auth cukup `fetch` + context. Query masuk di Fase 2 untuk data papan.
- Playwright memakai API tiruan (`page.route`). E2E penuh dengan Postgres + penangkap email belum ada.

## Belum
- Layar nama tampilan setelah masuk pertama (butuh `PATCH /auth/me`).
- `axe` di Playwright (butuh `@axe-core/playwright`), uji email di tiga penyedia, `/privasi` dan `/syarat` (teks persetujuan belum bertaut).
