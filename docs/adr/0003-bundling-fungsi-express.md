# ADR 0003: Cara Express dibundel di Vercel (belum terverifikasi)

- Tanggal: 7 Desember 2026
- Status: **terbuka, diuji di Fase 0d**

`apps/api` memakai ESM (`"type": "module"`), TypeScript, impor relatif **tanpa ekstensi**, dan
paket workspace `@avanboard/shared` yang diekspor sebagai sumber `.ts`. Ini hanya berjalan di
Vercel bila Vercel **membundel** fungsi (bukan sekadar menyalin berkas).

Uji di pratinjau pertama: `GET /api/healthz` harus 200 dan `GET /api/jobs/diag` (dengan
`CRON_SECRET`) menampilkan versi Node.

Bila gagal (mis. `ERR_MODULE_NOT_FOUND` atau "Unknown file extension .ts"), cadangan:
1. Tambah `tsup` di `apps/api` (`tsup src/index.ts --format esm --noExternal @avanboard/shared`),
   keluaran `dist/index.js`, dan ubah `entrypoint` di `vercel.json` ke `dist/index.js`.
2. Bila `services` bermasalah, pindah ke opsi 2 rencana 13.3 (proyek klasik).
