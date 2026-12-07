# Rencana Pembuatan Avanboard v6 (dari nol)

- **Tanggal:** 7 Desember 2026 (revisi 3.3)
- **Dasar:** analisis kode `papan-tulis-v4` (frontend, backend, migrasi, `rencana/`, riwayat git) + dokumentasi Vercel yang dibaca saat revisi ini
- **Status:** siap dikerjakan; sisa pertanyaan kecil di [bagian 17](#17-keputusan-dan-pertanyaan-sisa)
- **Tujuan:** papan tulis matematika yang **cepat**, **aman**, dan **mudah dirawat**: satu sumber gaya (Tailwind), backend **Express + TypeScript**, database **PostgreSQL di Supabase**, **login tanpa sandi** (tautan atau kode 6 digit lewat email, via Nodemailer), **web dan API di Vercel pada satu domain**, analitik **Vercel Web Analytics**, dan **tanpa fitur AI**.

## Status pengerjaan (diperbarui 7 Des 2026)

**Legenda:** `[x]` = sudah ada di kode. `[ ]` = belum ada, atau baru bisa dibuktikan saat rilis. Tidak ada butir yang
ditandai *lulus*: `npm install`, `npm run check`, dan seluruh tes **belum pernah dijalankan** pada kode ini
(hanya cek sintaks, `check-css`, `check-structure`, dan uji SQL di Postgres lokal).
Daftar periksa rilis (13.4) sengaja dibiarkan kosong: itu bukti, bukan keberadaan kode.

| Fase | Kode | Terbukti |
|---|---|---|
| 0 Fondasi | ada (sisa: font Atkinson, akun Supabase/Vercel/Gmail, uji deploy) | belum |
| 1 Masuk tanpa sandi | API, email id/en, `/masuk`, `/masuk/tautan`, penjaga rute, cleanup | belum |
| 2 sampai 6, pasca-rilis | belum disentuh | belum |

Menyimpang dari rencana di Fase 1: jeda kirim ulang 60 dtk hanya untuk peramban pemegang cookie `lc`;
5 tebakan salah mematikan tautan juga; tautan tak berlaku dijawab `410 LINK_INVALID`.
Rincian: `docs/fase-0-selesai.md` dan `docs/fase-1-status.md`.

Langkah berikut yang paling menentukan: `npm install && npm run format && npm run check`, lalu tes auth dengan
`TEST_DATABASE_URL`.

## Perubahan revisi 3

| Sebelumnya | Sekarang | Akibat |
|---|---|---|
| Murid memantau lewat polling | **Tanpa polling.** Snapshot saat tautan dibuka + tombol **Segarkan** + satu cek versi saat tab kembali aktif | Beban fungsi dan DB turun drastis; cocok dengan kuota Hobby (8.3) |
| Paket Vercel belum diputuskan | **Hobby** untuk pengembangan dan uji; **Pro wajib** sebelum dipakai lembaga/komersial | Batas keras Hobby dicatat di 13.3 dan 16 |
| Tautan masuk langsung menawarkan tombol | Halaman konfirmasi **menampilkan email tujuan** ("Masuk sebagai x@y.com?") lewat `POST /auth/peek-link` | Menutup login CSRF lewat tautan penyerang (11.1) |
| Tantangan lama dibatalkan saat ada permintaan baru | Tantangan lama **tetap berlaku** sampai kedaluwarsa/terpakai | Menutup penguncian akun lewat `/auth/start` berulang (11.1) |
| Anti-bot opsional | **Dihapus:** seperti v4, hanya pembatas laju (kini di Postgres); tanpa Turnstile/BotID/Cloudflare | Lebih sederhana; risikonya dicatat di bagian 16 |
| CSP: CSSOM atau `style-src-attr` (terbuka) | **Diputuskan:** `style-src-attr 'unsafe-inline'` + `worker-src 'self' blob:` | KaTeX memakai atribut `style` inline (11.4) |
| Pembatas laju hanya `/auth/*` | Tambah batas tulis, undangan, unggah per pengguna + kuota lampiran | 9.5 dan 10.3 |

## Perubahan revisi 2

| Sebelumnya | Sekarang | Akibat |
|---|---|---|
| Login email + sandi | **Tanpa sandi:** masukkan email → email berisi **tautan masuk** dan **kode 6 digit**; pengguna memakai salah satu | Tidak ada tabel/hash sandi, tidak ada "lupa sandi"; kualitas pengiriman email jadi inti sistem (bagian 11 dan 12) |
| Express di container, server tetap | **Express di Vercel** (Fluid Compute), satu proyek dengan frontend | Tidak ada proses latar; batas laju dan penghitung pindah ke Postgres; antrean email dihapus; email dikirim langsung (bagian 9 dan 13) |
| Satu asal lewat Caddy | **Satu asal lewat Vercel Services** (`/api/*` → backend, sisanya → frontend) | Cookie `__Host-` bekerja, tanpa CORS. Fitur Services masih **Beta** (ada cadangan) |
| Tanpa analitik | **Vercel Web Analytics** (+ opsional Speed Insights) dengan penyamaran URL berisi token | Bagian 8.6 |
| Realtime nanti | Tetap nanti | Vercel Functions mendukung SSE/WebSocket, tetapi penyebaran pesan lintas instance perlu bus bersama (bagian 15) |

---

## 1. Ringkasan

v4 bekerja dan fiturnya banyak, tetapi tiga hal membuatnya mahal dirawat:

1. **CSS tumbuh jadi tumpukan tambalan.** 58 berkas, 18.010 baris, 44 impor berurutan di `main.tsx`, dan sistem lapisan `legacy` + `boost-2…boost-12` untuk memenangkan perebutan prioritas. Tailwind hanya dipakai untuk komponen shadcn.
2. **Keamanan baru "cukup", belum "kuat".** Token sesi di `localStorage`, tidak ada Content-Security-Policy, `iframe` sandbox longgar, pembatas laju per instance.
3. **Data dan arsitektur kurang matang.** Satu papan = satu JSON besar yang disimpan utuh, murid memantau lewat polling, tautan lihat-saja berada di query string.

v6 memperbaiki akar masalahnya:

- **Satu berkas CSS** (`app.css`) berisi token Tailwind. Semua gaya komponen lewat kelas utilitas. Dijaga pemeriksaan otomatis di CI.
- **Login tanpa sandi** + cookie sesi `HttpOnly`: tidak ada sandi untuk dicuri atau dibobol, tidak ada token di `localStorage`.
- **Express dibuat "stateless"**: semua keadaan (sesi, batas laju, tantangan login) ada di Postgres, sehingga aman di Vercel yang menskalakan dan mematikan instance sesuka hati.
- **Skema Zod bersama** (`packages/shared`): satu definisi untuk validasi di server dan tipe di klien.
- **Logika murni v4 yang sudah dites** (kamera, geometri, grafik, luruskan bentuk) dipindahkan lewat audit, bukan ditulis ulang buta.

---

## 2. Ketentuan dan asumsi

| Ketentuan | Cara dipenuhi |
|---|---|
| npm terbaru | Node LTS aktif + npm bawaannya; `npm ci`; versi dikunci (bagian 5) |
| Vite terbaru | Vite 8.x (8.4.1 per 2 Des 2026) |
| React terbaru | React 19.x (versi stabil terbaru saat Fase 0) |
| TypeScript | Mode `strict` di web, api, dan shared |
| CSS + Tailwind **1 sumber** | Hanya `app.css`; aturan dan pemeriksaan di bagian 7 |
| Backend Express.js (TypeScript) | Express 5, berjalan sebagai Vercel Function |
| PostgreSQL di Supabase | Hanya sebagai database (dan Storage); **tanpa** Supabase Auth |
| Nodemailer | Mengirim email tautan + kode masuk dan undangan |
| Login | **Email saja**: tautan masuk **atau** kode 6 digit |
| Hosting | **Frontend dan backend di Vercel, satu domain**; paket **Hobby** untuk pengembangan/uji, **Pro** sebelum dipakai lembaga/komersial |
| Analitik | **Vercel Web Analytics** |
| Tanpa AI "rapikan tulisan" | Seluruh jalur Gemini dibuang (daftar di bagian 14); **luruskan bentuk tetap** |
| Kelas langsung | Setelah rilis pertama |
| Lisensi | MIT |

---

## 3. Pelajaran dari v4 (kesalahan yang tidak boleh diulang)

### 3.1 CSS dan gaya

| # | Temuan di v4 | Bukti | Akibat | Aturan v6 |
|---|---|---|---|---|
| C1 | CSS terpecah dan bertumpuk | 58 berkas, 18.010 baris; 44 `import '*.css'` di `main.tsx`; nama berlapis versi: `panel-ui-v4`, `panel-ui-v5`, `board-ui-v3`, `design-v2`, `flat`, `tenang`, `chrome-fix`, `hide-buttons`, `ui-fine`, `graph-polish`, `graph-clean` | Tidak jelas aturan mana yang menang; perubahan kecil merusak tempat lain | Satu `app.css`. Tidak ada berkas CSS lain selain vendor |
| C2 | Perang prioritas selector | `@layer legacy, boost-2, boost-3, boost-4, boost-5, boost-8, boost-10, boost-12` di `shadcn.css`; plugin `cssLayers.ts` membungkus semua CSS lama otomatis; komentar menyebut "pengganti tangga `:root:root...`" | Tambalan di atas tambalan; 24 `!important` masih ada | Tidak ada lapisan buatan. Urutan Tailwind bawaan saja |
| C3 | Tailwind setengah jalan | `shadcn.css` memuat Tailwind **tanpa preflight**; 1.049 baris `className` bercampur dengan 18 ribu baris CSS kustom | Dua sistem gaya hidup berdampingan | Preflight hidup sejak hari pertama; semua gaya = utilitas |
| C4 | Berkas kembar | `dialog.css` dan `embed.css` ada di `src/components/` **dan** `src/styles/components/`; `frontend/2026-12-06-grafik-mandiri.md` kembar dengan `rencana/` | Bingung mana yang dipakai | Satu lokasi per hal; CI menolak nama berkas kembar |
| C5 | Token ada tapi tidak ditegakkan | `tokens.css` menulis aturan "pakai token", tetapi perlu tes khusus (`cssTokens.test.ts`, `cssBaseline.test.ts`, `cssLayers.test.ts`) untuk menjaga CSS | Tes dipakai menambal arsitektur yang rapuh | Token di `@theme` → utilitas terbentuk otomatis. Linter melarang nilai liar |
| C6 | Mode gelap lewat filter | `index.css`: kartu grafik dibuat "SEBELUM filter balik warna" | Warna grafik sulit dikendalikan dan diuji | Grafik digambar dengan warna dari token tema, tanpa filter pembalik |
| C7 | Riwayat git penuh "merapikan css" | Commit: "Merapikan css secara bertahap", "Merapikan button dan icon", "Sedikit bug dan merapikan css" | Waktu habis membereskan, bukan membangun | Pagar otomatis sejak Fase 0 (bagian 7.6) |

### 3.2 Keamanan

| # | Temuan di v4 | Bukti | Risiko | Aturan v6 |
|---|---|---|---|---|
| S1 | Token sesi di `localStorage` | `frontend/src/api/client.ts` (`TOKEN_KEY = 'papan:token'`), dikirim sebagai `Authorization: Bearer` | Satu celah XSS = sesi dicuri | Cookie `HttpOnly; Secure; SameSite=Lax` |
| S2 | Tanpa CSP | `frontend/vercel.json` hanya mengatur `nosniff`, `Referrer-Policy`, `Permissions-Policy` | XSS tidak dibatasi apa pun | CSP ketat (bagian 11) |
| S3 | `iframe` sandbox longgar | `EmbedLayer.tsx`: `allow-scripts allow-same-origin allow-popups…`; PDF tanpa sandbox | Sisipan jahat berjalan dengan hak besar | Daftar putih host di klien **dan** server, `frame-src` di CSP, sandbox minimal |
| S4 | Banyak `dangerouslySetInnerHTML` | 8 tempat (hasil KaTeX) | Tersebar, sulit diaudit | Satu komponen `<Math>` sebagai satu-satunya pintu; KaTeX `trust: false` |
| S5 | Pembatas laju per instance (di memori) | README v4 mengakuinya "jaring pengaman kasar" | Percobaan login bisa disebar ke banyak instance | Penghitung di Postgres (satu-satunya tempat yang benar di Vercel) |
| S6 | `originGuard` longgar | Permintaan tanpa header `Origin` lolos | CSRF hanya bergantung pada Bearer | Pemeriksaan `Origin`/`Sec-Fetch-Site` untuk metode yang mengubah data |
| S7 | Evaluasi rumus pengguna | `mathjs` (`lib/mathExpr.ts`) | Ekspresi liar bila `evaluate` tidak dibatasi | Hanya `parse` + daftar putih simpul dan fungsi |
| S8 | Koneksi DB memakai role `postgres` | Komentar di `001_init.sql` | Hak terlalu besar bila kredensial bocor | Role khusus aplikasi, hak minimum |
| S9 | Token tautan lihat-saja di query string (`/board?share=<token>`) dan `@vercel/analytics` terpasang tanpa penyamaran | `lib/sharing.ts` (`sharedPath`), `main.tsx` | Token bisa ikut tercatat di analitik, riwayat peramban, dan log | Jalur `/s/:token` + `beforeSend` menyamarkan URL di analitik + `Referrer-Policy: no-referrer` |

### 3.3 Arsitektur dan data

| # | Temuan di v4 | Akibat | Aturan v6 |
|---|---|---|---|
| A1 | Satu papan = satu JSONB besar (maks 20.000 goresan, ±3,8 MB), disimpan utuh | Boros bandwidth, mudah bentrok | Satu baris per **halaman**, versi per halaman, simpan dengan `If-Match` |
| A2 | Murid memantau dengan polling | Boros fungsi/DB (40 murid ≈ 48 ribu permintaan/jam) | Tanpa polling: snapshot + Segarkan + cek versi saat tab aktif; realtime pasca-rilis |
| A3 | Backend v4 dirancang untuk Vercel tetapi menyimpan keadaan di memori | Batas laju tidak efektif | Backend v6 **stateless**: keadaan hanya di Postgres |
| A4 | Dua runner tes (`node --test` + Vitest) | Dua cara menulis tes | Satu runner: Vitest di semua paket |
| A5 | Berkas raksasa | 14 berkas non-tes > 500 baris; `graphLayer.ts` 1.865, `pointerController.ts` 859, `LoginPage.tsx` 847, `BoardMenu.tsx` 827, `boardStore.ts` 692 | Batas 300 baris (peringatan), 500 (galat) |
| A6 | Zod beda versi dan skema ganda | Frontend zod 3, backend zod 4; bentuk data ditulis dua kali | `packages/shared` dengan **satu** zod 4 |
| A7 | Dokumentasi basi | `vite.config.ts` menyebut "repo papan-tulis-backend"; nama paket `papan-tulis-dasar`; belum ada `LICENSE`; font Atkinson tanpa berkas lisensi | Dokumen dan lisensi masuk daftar periksa rilis |
| A8 | Dua proyek Vercel terpisah (frontend dan backend) dengan asal berbeda | Butuh CORS, token di `localStorage` | Satu proyek, satu asal, tanpa CORS |

### 3.4 Yang **bagus** di v4 dan dipertahankan

- Goresan dalam koordinat dunia, kamera terpisah.
- Logika murni dipisah dari tampilan (`engine/`, `graph/`) dengan tes (142 berkas tes).
- Data papan hanya bertambah (bidang opsional), papan lama tetap terbuka.
- Jawaban endpoint akun seragam (anti penebakan email); papan tanpa akses dijawab 404.
- Tes yang menjaga panduan sama dengan kode (pintasan, nama tombol).
- Salinan lokal IndexedDB, deteksi bentrok versi, pemulihan.

---

## 4. Prinsip v6

1. **Satu sumber untuk satu hal.** Gaya: `app.css`. Bentuk data: skema Zod di `shared`. Teks UI: kamus `id.ts`. Token: `@theme`.
2. **Aturan ditegakkan mesin, bukan ingatan.** Linter dan skrip CI menolak pelanggaran gaya, ukuran berkas, dan celah umum.
3. **Aman secara bawaan.** Tanpa sandi, cookie `HttpOnly`, CSP ketat, validasi di server untuk semua masukan, hak DB minimum.
4. **Stateless di server.** Tidak ada keadaan di memori proses; semuanya di Postgres.
5. **Logika murni dulu.** Mesin papan dan grafik adalah TypeScript murni tanpa React, dites sebelum dipasang ke UI.
6. **Kecil dan terpecah.** Berkas ≤ 300 baris; fitur berat (KaTeX, JSXGraph, pdf.js) dimuat malas.
7. **Layar sempit dulu** (360 px). Sentuh dan pena adalah warga kelas satu.
8. **Gagal dengan tenang.** Offline tidak menghilangkan tulisan guru.
9. **Tanpa AI.** Tidak ada panggilan model, kunci model, atau teks hukum tentangnya.
10. **Data hanya bertambah.** Skema papan berversi (`schemaVersion`); migrasi eksplisit.
11. **Analitik tanpa membocorkan.** Tidak ada isi papan, email, atau token di analitik.

---

## 5. Tumpukan teknologi dan penguncian versi

> Nomor di bawah adalah yang **terverifikasi** saat rencana ini ditulis. Saat Fase 0, jalankan `npm view <paket> version`, lalu kunci versi **tepat** (tanpa `^`).

| Lapisan | Pilihan | Catatan versi |
|---|---|---|
| Runtime | Node LTS aktif terbaru | Cek nodejs.org dan runtime yang didukung Vercel; tulis di `.nvmrc` dan `engines` |
| Paket | npm workspaces | `.npmrc`: `save-exact=true`, `engine-strict=true`; `npm ci` di CI |
| Bundler web | **Vite 8.x** | 8.4.1 (2 Des 2026). Bukan pra-rilis |
| Bahasa | **TypeScript** terbaru stabil | Ekosistem sudah membicarakan TS 7.x; pastikan stabil sebelum mengunci |
| UI | **React 19.x** + Zustand 5 | Terbaru stabil saat Fase 0 |
| Gaya | **Tailwind CSS 4.x** + `@tailwindcss/vite` | Terakhir terverifikasi 4.3.1 (Juni 2026); cek yang terbaru |
| Komponen dasar | Radix primitives (gaya shadcn, disalin ke repo) + `class-variance-authority` + `tailwind-merge` | Cocok dengan Tailwind, preflight hidup |
| Rumus | KaTeX | `trust: false`, `strict: 'error'` |
| Grafik | JSXGraph + parser rumus terbatas | Dimuat malas |
| PDF | `pdfjs-dist` | Dimuat malas |
| Pena | `perfect-freehand` | |
| Data klien | TanStack Query + `idb` (IndexedDB) | |
| Router | React Router atau TanStack Router | Pilih satu di Fase 0 |
| Backend | **Express 5** + TypeScript strict | Dev: `tsx`; produksi: ekspor `app` sebagai bawaan (zero-config Vercel) |
| Platform | **Vercel** (Fluid Compute) + `@vercel/functions` | `waitUntil` untuk kerja ringan setelah respons |
| Validasi | **Zod 4** di `packages/shared` | Satu versi untuk semua |
| Akses DB | `pg` + **Kysely** (kueri bertipe) | Tipe tabel dihasilkan dari DB; pool kecil |
| Migrasi | `node-pg-migrate` (berkas SQL bernomor) | Aman diulang |
| Keamanan HTTP | `helmet`, middleware origin/CSRF sendiri | Tanpa `cors` (satu asal) |
| Pembatas laju | Penghitung di Postgres (bagian 9.5) | `express-rate-limit` bawaan memori **tidak dipakai** |
| Email | **Nodemailer** + SMTP **Gmail** (Sandi Aplikasi, seperti v4) | Penyedia diganti lewat `SMTP_*` tanpa ubah kode (mis. ke Brevo nanti) |
| Log | `pino` (JSON ke stdout) | Tanpa data pribadi |
| Analitik | **`@vercel/analytics`** (+ `@vercel/speed-insights` opsional) | Bagian 8.6 |
| Tes | **Vitest** (web, api, shared) + Testing Library + **Playwright** + `supertest` | Postgres sungguhan di CI (service container) |
| Mutu kode | ESLint 9 (flat) + typescript-eslint, Prettier, `eslint-plugin-security` | |
| DB | PostgreSQL 15+ di Supabase, region Singapura | Hanya DB + Storage |
| Berkas | Supabase Storage, bucket **privat**, URL bertanda tangan | Kunci service role hanya di backend |

**Kebersihan rantai pasok:** `package-lock.json` di-commit; Renovate/Dependabot dengan jeda rilis (mis. 7 hari) sebelum versi baru diterima; `npm audit signatures`; `npm audit` di CI.

---

## 6. Struktur repositori

Satu repo, tiga paket (npm workspaces), **satu proyek Vercel**.

```
avanboard/
├── apps/
│   ├── web/                      Frontend (Vite + React + TS + Tailwind)
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── src/
│   │   │   ├── main.tsx
│   │   │   ├── styles/
│   │   │   │   └── app.css       SATU-SATUNYA berkas gaya milik proyek
│   │   │   ├── app/              router, provider, layout
│   │   │   ├── features/
│   │   │   │   ├── auth/         /masuk, /masuk/tautan
│   │   │   │   ├── dashboard/
│   │   │   │   ├── board/        UI papan: toolbar, menu, halaman
│   │   │   │   ├── graph/        panel grafik
│   │   │   │   ├── embed/        lampiran gambar, PDF, video
│   │   │   │   ├── share/        undang, tautan lihat-saja
│   │   │   │   └── guide/
│   │   │   ├── engine/           TS murni: kamera, alat, riwayat, render (tanpa React)
│   │   │   ├── math/             LaTeX → ekspresi → kurva (TS murni)
│   │   │   ├── ui/               komponen dasar (button, dialog, menu, tooltip)
│   │   │   ├── api/              klien fetch bertipe dari skema shared
│   │   │   ├── analytics/        pembungkus @vercel/analytics + penyamaran URL
│   │   │   ├── i18n/             id.ts (sumber), en.ts (harus cocok tipenya)
│   │   │   └── lib/
│   │   └── public/               font (+ berkas lisensi), ikon, manifest
│   └── api/                      Backend Express (TypeScript)
│       ├── src/
│       │   ├── index.ts          ekspor `app` (Vercel); dev.ts menjalankan listen lokal
│       │   ├── app.ts            susunan middleware
│       │   ├── config/           env divalidasi dengan zod
│       │   ├── db/               pool pg, Kysely, tipe
│       │   ├── middleware/       request-id, log, origin/CSRF, rate limit (Postgres), auth, galat
│       │   ├── modules/
│       │   │   ├── auth/         start, verify-code, verify-link, sesi
│       │   │   ├── boards/       papan, halaman, anggota, tautan
│       │   │   ├── assets/       unggah (URL bertanda tangan), validasi isi
│       │   │   ├── mail/         templat + pengirim Nodemailer
│       │   │   └── jobs/         pembersihan terjadwal (dilindungi CRON_SECRET)
│       │   └── lib/              crypto, http error, tautan
│       └── db/migrations/        001_*.sql, 002_*.sql …
├── packages/
│   └── shared/                   Skema Zod + tipe + batas (dipakai web dan api)
│       └── src/ { board.ts, auth.ts, limits.ts, embed.ts }
├── docs/                         README, keputusan (ADR), panduan keamanan
├── .github/workflows/            ci.yml, security.yml
├── vercel.json                   services + rewrites + header (bagian 13.3)
├── .editorconfig, .nvmrc, .npmrc
├── LICENSE                       MIT
└── package.json                  workspaces + skrip akar
```

**Skrip akar:** `npm run dev` (web + api; atau `vercel dev` untuk meniru produksi), `npm run check` (lint + tipe + tes + pemeriksaan CSS), `npm run build`, `npm run migrate`.

**Aturan `shared`:** hanya skema, tipe, dan konstanta batas. Tidak boleh mengimpor React, Express, atau `pg`.

---

## 7. CSS: Tailwind satu sumber

### 7.1 Aturan inti

1. **Satu berkas gaya milik proyek:** `apps/web/src/styles/app.css`. CSS vendor (KaTeX, JSXGraph) diimpor di sana.
2. **Semua gaya komponen = kelas utilitas** di TSX. Varian tombol/kartu lewat `cva`.
3. **Token hanya di `@theme`.** Warna, jarak, radius, durasi, dan skala `z-index` didefinisikan sekali, otomatis menjadi utilitas (`bg-paper`, `text-ink`, `z-dialog`).
4. **Preflight Tailwind hidup.** Tidak ada reset tandingan.
5. **Tema papan lewat variabel CSS**, bukan CSS terpisah per tema.
6. **Tidak ada `!important`, tidak ada `@apply`, tidak ada warna heksadesimal di luar `@theme`.**

### 7.2 Isi `app.css` (garis besar)

```css
@import 'tailwindcss';
@import 'katex/dist/katex.min.css' layer(vendor);

@source '../**/*.{ts,tsx}';

@theme {
  /* warna merek */
  --color-brand: #f9e000;
  --color-accent: #5b2ee8;
  --color-danger: #dc1f37;

  /* permukaan: nilainya digeser oleh data-tone (lihat di bawah) */
  --color-paper: var(--tone-paper);
  --color-ink: var(--tone-ink);
  --color-grid: var(--tone-grid);

  /* ukuran kontrol */
  --spacing-btn: 2.75rem;
  --spacing-pill: 3.375rem;
  --radius-btn: 0.75rem;

  /* gerak */
  --duration-fast: 150ms;
  --duration-base: 200ms;
  --duration-slow: 300ms;

  /* skala z-index: satu sumber */
  --z-board: 0;
  --z-float: 10;
  --z-notice: 20;
  --z-panel: 30;
  --z-dialog: 40;
  --z-update: 50;
  --z-toast: 60;
  --z-tooltip: 70;
}

:root { --tone-paper: #fff; --tone-ink: #111; --tone-grid: #d7dae2; }
[data-tone='dark']  { --tone-paper: #0b0b0c; --tone-ink: #f4f4f5; --tone-grid: #393e49; }
[data-tone='green'] { --tone-paper: #285a43; --tone-ink: #e6efe9; --tone-grid: #457861; }

@custom-variant coarse (@media (pointer: coarse));
@custom-variant tone-dark (&:where([data-tone='dark'], [data-tone='dark'] *));
@custom-variant large-ui (&:where([data-ui='large'], [data-ui='large'] *));
```

### 7.3 Cara menulis komponen

- Tombol: `cva('inline-flex size-(--spacing-btn) items-center justify-center rounded-btn focus-visible:outline-2 coarse:size-14', { variants: {...} })`.
- Nilai yang dihitung saat berjalan (kamera, posisi lampiran) lewat **variabel CSS**: `style={{ '--x': px, '--y': py }}` lalu `translate-x-(--x)`. `style={{}}` lain dilarang.
- Kontras tinggi, tombol besar, kurangi gerak = varian (`contrast-more:`, `large-ui:`, `motion-reduce:`), bukan berkas CSS baru.

### 7.4 Yang boleh di luar utilitas

Hanya: `@theme`, token tema (`:root`, `[data-tone]`), `@custom-variant`, `@utility` untuk pola yang benar-benar berulang (mis. `hit-target`), dan impor vendor. Kanvas memakai warna token yang dibaca dari `getComputedStyle` saat tema berganti.

### 7.5 Grafik tanpa filter pembalik

JSXGraph digambar dengan warna dari token tema aktif. Tidak ada `filter: invert()`. Saat tema berganti, grafik digambar ulang.

### 7.6 Pagar otomatis (CI gagal bila dilanggar)

| Pemeriksaan | Alat |
|---|---|
| Hanya `app.css` + vendor yang boleh ada di `src/` | `scripts/check-css.mjs` |
| Tidak ada `!important`, `@apply`, `z-index` angka, warna `#hex`/`rgb()` di luar `@theme` | `scripts/check-css.mjs` |
| Kelas tidak dikenal atau saling bertentangan | `eslint-plugin-better-tailwindcss` |
| Urutan kelas konsisten | `prettier-plugin-tailwindcss` |
| Nilai sembarang `[...]` hanya dari daftar izin | aturan ESLint kustom |
| `style={{}}` hanya untuk variabel CSS (`--*`) | aturan ESLint kustom |
| Berkas ≤ 300 baris (peringatan), 500 (galat) | ESLint `max-lines` |

Dipasang **di Fase 0, sebelum ada komponen pertama.**

---

## 8. Frontend

### 8.1 Mesin papan (`engine/`, TS murni)

- **Model data:** `Board → Page[] → Item[]`; `Item` = `stroke | shape | latex | graph | embed`. Koordinat dunia; kamera terpisah. Skema ada di `packages/shared`.
- **Skema berversi:** `schemaVersion: 1`; divalidasi zod saat memuat.
- **Alat:** pena (tekanan), stabilo, bentuk, arsir, penghapus, pilih (kotak/lasso), laser, teks LaTeX.
- **Luruskan bentuk otomatis (bukan AI):** tahan pena di akhir coretan, bentuk goyah dirapikan secara geometri lokal. Dipindahkan dari `engine/straighten.ts` bersama tesnya; bisa dimatikan di pengaturan.
- **Riwayat:** urungkan/ulangi berbasis perintah, dengan tes properti.
- **Render:** `requestAnimationFrame`, lapisan terpisah (latar, goresan, seleksi); `OffscreenCanvas` bila tersedia.
- **Pointer:** `pointerController` dipecah jadi mesin status kecil (pena, jari, penolakan telapak, dua jari). Tidak ada berkas > 300 baris.
- **Pindahan dari v4 (setelah audit, tes ikut):** kamera/zoom, geometri, riwayat, halaman, luruskan bentuk, ekspor, `graph/` (kurva, titik penting, arsiran).

### 8.2 Halaman dan rute

`/` landing · `/board` coba tanpa akun · `/b/:id` papan · `/s/:token` lihat-saja · `/masuk` (email → kode) · `/masuk/tautan` (konfirmasi tautan) · `/dashboard` · `/panduan` · `/shortcut` · `/transformasi` · `/privasi` · `/syarat` · 404.

Landing dan halaman hukum **tidak** mengunduh KaTeX/JSXGraph/pdf.js (dijaga tes ukuran bundel). HTML per rute dibuat saat build untuk SEO (skrip kecil).

### 8.3 Data dan simpan

- **Server state:** TanStack Query; respons divalidasi dengan skema `shared`.
- **Simpan otomatis:** tulis dulu ke IndexedDB, lalu kirim ke server dengan jeda pendek.
- **Protokol simpan:** `PUT /api/boards/:id/pages/:pageId` dengan `If-Match: <version>`. Bentrok → `409` + versi server → layar pemulihan (versi saya / versi server / simpan keduanya).
- **Kompresi:** badan permintaan di-gzip. Vercel membatasi badan permintaan/respons fungsi sekitar **4,5 MB**, jadi batas halaman (2 MB setelah dibuka) aman; berkas besar **tidak** lewat fungsi (bagian 11.4).
- **Murid (lihat-saja), tanpa polling:** membuka `/s/:token` mengunduh **snapshot** papan. Tombol **Segarkan** mengunduh ulang. Saat tab kembali aktif (`visibilitychange`), klien memanggil `GET /shared/:token/version` **satu kali** (paling sering sekali per 30 detik); bila versi naik, tampil lencana "Ada pembaruan, Segarkan" (isi tidak diganti otomatis). **Tidak ada** `setInterval` atau permintaan berulang. Endpoint versi = satu kueri berindeks, `Cache-Control: no-store`, kena pembatas laju per IP.

### 8.4 Layar masuk (tanpa sandi)

1. `/masuk`: satu kolom email + tombol **Kirim tautan dan kode**. Teks persetujuan: "Dengan masuk, Anda menyetujui Syarat dan Privasi." Tidak ada kolom sandi.
2. Setelah dikirim: kolom **kode 6 digit** (otomatis fokus, tempel didukung, `autocomplete="one-time-code"`) + penghitung "kirim ulang dalam 60 dtk" + teks "atau buka tautan di email Anda".
3. `/masuk/tautan`: halaman membaca token dari **fragmen URL** (`#t=…`), memanggil `POST /auth/peek-link` untuk mengetahui email tujuan (tanpa menandai terpakai), lalu menampilkan **"Masuk sebagai x@y.com?"** dan tombol **Lanjutkan masuk**. Bila email bukan milik pengguna, tersedia tautan "Bukan saya" yang tidak melakukan apa-apa selain menutup halaman. Token dipakai (`verify-link`) hanya saat tombol ditekan (alasan di 11.1).
4. Setelah masuk pertama kali: tanya nama tampilan (opsional, bawaan dari bagian depan email) lalu ke dashboard.

### 8.5 Aksesibilitas dan bahasa

- Target WCAG 2.2 AA; pemeriksaan `axe` di Playwright untuk rute utama.
- Teks isi ≥ 13 px; fokus terlihat; `Esc` menutup satu lapisan (satu hook `useLayer`).
- Penanda bentuk pada warna pena, palet ramah buta warna, kontras tinggi.
- i18n: `id.ts` adalah sumber; `en.ts` harus memenuhi **tipe yang sama**, jadi kunci kurang = galat kompilasi. Email juga dua bahasa.

### 8.6 Analitik (Vercel Web Analytics)

- Pasang `@vercel/analytics` dan aktifkan Web Analytics di dasbor proyek. Dimuat setelah halaman interaktif; tidak memblokir render.
- **Penyamaran URL wajib** lewat `beforeSend`: ubah `/s/<token>` menjadi `/s/[token]`, `/b/<id>` menjadi `/b/[id]`, buang semua query dan fragmen. Tes unit memastikan fungsi ini.
- **Peristiwa kustom dibatasi** pada beberapa nama tetap (mis. `login_success`, `board_created`, `share_enabled`, `export_done`), **tanpa** isi papan, email, nama, atau id. Daftar peristiwa ada di satu berkas dan dites.
- Opsional: `@vercel/speed-insights` untuk Web Vitals.
- **Kuota (per dokumentasi Vercel yang dibaca):** paket Hobby menyertakan 50.000 peristiwa/bulan dan pengumpulan berhenti setelah batas terlewati; paket Pro menyertakan 100.000 peristiwa lalu berbayar per peristiwa tambahan. Tiap tampilan halaman dan tiap peristiwa kustom dihitung. Karena papan adalah aplikasi satu halaman, jangan memicu `pageview` pada setiap perpindahan kecil. Di Hobby pengumpulan berhenti setelah batas terlewati: pantau pemakaian dan jangan menambah peristiwa kustom di luar daftar tetap.
- **Privasi:** tulis di halaman Privasi bahwa analitik dikumpulkan lewat Vercel Web Analytics dan apa yang dicatat. Verifikasi di halaman Privacy dokumentasi Vercel (cookie, pengenal, retensi) sebelum menyatakannya; bila ada kewajiban persetujuan di wilayah Anda, tambahkan sesuai.
- Skrip analitik dilayani dari asal sendiri; uji di Fase 0 bahwa CSP `script-src 'self'` dan `connect-src 'self'` tidak memblokirnya.

### 8.7 Kinerja

- Anggaran ukuran bundel per rute (`size-limit`) di CI.
- Pemuatan malas: KaTeX, JSXGraph, pdf.js, dialog berat.
- Font di-host sendiri, disubset, `font-display: swap`, **berkas lisensi disertakan**.
- PWA lewat `vite-plugin-pwa`, dengan pembaruan yang menawarkan muat ulang. Rute `/api/*` **tidak** di-cache service worker.

---

## 9. Backend Express (TypeScript) di Vercel

### 9.1 Bentuk layanan

Express berjalan sebagai Vercel Function (Fluid Compute): instance dapat dipakai bersama banyak permintaan, tetapi dimatikan dan dibuat sesuka platform. Express dikerjakan **tanpa keadaan di memori**.

```
Peramban ──HTTPS──► Vercel (satu domain)
                      ├─ /api/*  ──► Express (Function) ──► Supabase Postgres (pooler)
                      │                  ├──► Supabase Storage (URL bertanda tangan)
                      │                  └──► SMTP (Nodemailer)
                      └─ /*      ──► frontend statis (Vite build)
```

- Ekspor `app` sebagai bawaan; `app.listen` hanya di `dev.ts` untuk pengembangan lokal. `express.static()` **diabaikan** di Vercel (file statis dilayani frontend).
- Fungsi dibuat di region **Singapura** (`sin1`) agar dekat dengan Supabase (ap-southeast-1). Cek apakah paket Anda boleh memilih region.
- Batas penting di Vercel: badan permintaan/respons ~4,5 MB; durasi bawaan 300 detik; file sistem tidak bisa ditulis.

### 9.2 Urutan middleware

1. `request-id` → 2. `pino` (log JSON) → 3. `helmet` → 4. batas ukuran badan (`express.json({ limit })`) → 5. pemeriksaan `Origin`/`Sec-Fetch-Site` untuk metode yang mengubah data → 6. pembatas laju (Postgres) → 7. sesi (`requireAuth`, per rute) → 8. validasi zod → 9. handler → 10. penangan galat tunggal.

Tidak ada CORS: web dan API satu asal. Express 5 menangkap galat dari handler `async` otomatis.

### 9.3 Aturan kode

- Struktur per modul: `*.routes.ts` (jalur + validasi), `*.service.ts` (aturan bisnis), `*.repo.ts` (kueri Kysely). Rute tidak menyentuh DB langsung.
- Semua kueri bertipe dan berparameter (tidak ada penyusunan string SQL).
- Galat dalam satu bentuk: `{ "error": "...", "code": "KODE" }` (kode stabil, pesan boleh berubah).
- Validasi masukan di server untuk **semua** bidang memakai skema `shared`. Tidak percaya klien.
- `config/env.ts` memvalidasi env; **gagal cepat** bila rahasia wajib kosong.
- **Dilarang:** keadaan di variabel modul (sesi, cache, penghitung), tulis berkas lokal, `setInterval`/pekerja latar.
- Kerja ringan setelah respons (mis. catatan audit) memakai `waitUntil(promise)` dari `@vercel/functions` (argumen berupa **Promise**, bukan fungsi).
- Alamat IP klien dibaca dari `x-forwarded-for` yang diatur Vercel; atur `trust proxy` dan **uji** di pratinjau agar penghitung laju per IP benar.

### 9.4 Endpoint (ringkas; semua di bawah `/api`)

| Kelompok | Jalur |
|---|---|
| Kesehatan | `GET /healthz`, `GET /readyz` |
| Akun | `POST /auth/start`, `POST /auth/verify-code`, `POST /auth/peek-link`, `POST /auth/verify-link`, `POST /auth/logout`; `GET/PATCH/DELETE /auth/me`; `GET /auth/sessions`, `DELETE /auth/sessions/:id` |
| Papan | `GET/POST /boards`, `GET/PATCH/DELETE /boards/:id`, `POST /boards/:id/duplicate`, `POST /boards/:id/restore` |
| Halaman | `GET/PUT /boards/:id/pages/:pageId`, `POST/DELETE /boards/:id/pages`, `PUT /boards/:id/pages/order` |
| Anggota | `GET/POST /boards/:id/members`, `PATCH/DELETE /boards/:id/members/:memberId`, `POST /boards/:id/members/:memberId/resend` |
| Tautan | `POST/DELETE /boards/:id/share`, `GET /shared/:token`, `GET /shared/:token/version` |
| Lampiran | `POST /boards/:id/assets/upload-url`, `POST /boards/:id/embeds` |
| Terjadwal | `POST /jobs/cleanup` (hanya dengan `CRON_SECRET`) |

### 9.5 Pembatas laju di Postgres

Penghitung jendela tetap, satu pernyataan atomik:

```sql
insert into rate_limits (key, window_start, count)
values ($1, $2, 1)
on conflict (key, window_start) do update set count = rate_limits.count + 1
returning count;
```

`key` = `auth:start:ip:<ip>`, `auth:start:email:<hash email>`, `auth:code:ip:<ip>`, `auth:peek:ip:<ip>`, `shared:ip:<ip>`, `write:user:<id>`, `invite:user:<id>`, `upload:user:<id>`, dst. Endpoint non-auth juga dibatasi (nilai awal: tulis halaman 60/menit/pengguna, undangan 50/hari/papan, `upload-url` 30/jam/pengguna); ukur di Fase 6. Jika `count > batas` → `429` dengan `Retry-After`. Baris lama dibersihkan oleh pekerjaan terjadwal harian.

Lapis pertama tambahan: aturan **Vercel Firewall** (batas laju pada `/api/auth/*`) bila tersedia di paket Anda; lapis ini tidak menggantikan penghitung di Postgres.

### 9.6 Pekerjaan terjadwal

Satu pekerjaan harian (`/api/jobs/cleanup`, dipanggil Vercel Schedules atau Cron, diverifikasi dengan `Authorization: Bearer $CRON_SECRET`):

- hapus `login_challenges` kedaluwarsa dan sesi kedaluwarsa,
- hapus baris `rate_limits` lama,
- hapus permanen papan di sampah lebih dari 30 hari (beserta berkas Storage-nya).

Di Hobby, pekerjaan terjadwal paling sering sekali sehari (dan waktunya tidak presisi); harian sudah cukup. Karena menyentuh DB tiap hari, pekerjaan ini diharapkan sekaligus mencegah proyek Supabase gratis dijeda karena tidak aktif; **verifikasi** perilaku ini di Fase 0 dan tetap pantau.

---

## 10. Database (PostgreSQL di Supabase)

### 10.1 Aturan

- **RLS aktif di semua tabel, tanpa kebijakan** (deny-all untuk kunci publik). Express terhubung langsung, bukan lewat PostgREST.
- Express memakai **role khusus aplikasi** (`avan_app`) dengan hak hanya pada tabel yang perlu; bukan `postgres`.
- **Koneksi dari fungsi serverless:** gunakan **Transaction pooler** Supabase (port 6543), pool `pg` kecil per instance (mis. `max: 5`) dengan `idleTimeoutMillis` pendek. Hindari fitur yang butuh sesi tetap (mis. `LISTEN/NOTIFY`, prepared statement bernama). Cek apakah `@vercel/functions` menyediakan pembantu pool untuk Fluid Compute dan pakai bila ada.
- Migrasi SQL bernomor lewat `node-pg-migrate`, aman diulang (`if not exists`), dan ada tes migrasi dari nol di CI. Migrasi dijalankan dari CI/komputer pengembang, **bukan** saat fungsi dimulai.
- Paket gratis Supabase menjeda proyek yang tidak aktif (tercatat di rencana realtime v4: 7 hari). Untuk uji, pekerjaan harian 9.6 menjaga aktivitas; sebelum dipakai kelas sungguhan, pakai paket berbayar (bersama Vercel Pro).

### 10.2 Skema (garis besar)

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  email_verified_at timestamptz not null default now(),  -- akun hanya lahir setelah email terbukti
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index users_email_key on users (lower(email));

create table login_challenges (                -- satu tantangan = satu tautan + satu kode
  id uuid primary key default gen_random_uuid(),
  email text not null,                          -- dinormalisasi: huruf kecil, dipangkas
  link_token_hash bytea not null unique,        -- sha256 dari token acak 256 bit
  code_hash bytea not null,                     -- HMAC-SHA256(pepper, id || kode)
  browser_hash bytea not null,                  -- sha256 rahasia di cookie __Host-lc
  attempts smallint not null default 0,         -- tebakan kode salah
  lang text not null default 'id',
  ip_prefix text, user_agent text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,              -- sekarang + 10 menit
  consumed_at timestamptz                       -- terisi saat tautan ATAU kode dipakai
);
create index on login_challenges (lower(email), created_at desc);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash bytea not null unique,             -- sha256 dari token acak 256 bit
  user_agent text, ip_prefix text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table rate_limits (                      -- bagian 9.5
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

create table boards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  title text not null default 'Papan tanpa judul',
  schema_version smallint not null default 1,
  share_token text unique,                      -- acak ≥ 192 bit; kosong = tidak dibagikan
  allow_copy boolean not null default false,
  trashed_at timestamptz,                       -- sampah (hapus lunak)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table board_pages (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  position integer not null,
  data jsonb not null default '[]',             -- daftar item halaman ini saja
  version integer not null default 1,           -- naik 1 tiap simpan; dasar If-Match
  item_count integer not null default 0,
  updated_by uuid references users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (board_id, position) deferrable initially deferred
);

create table board_members (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  email text not null,
  role text not null check (role in ('viewer','editor')),
  invited_by uuid references users(id) on delete set null,
  invite_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index board_members_key on board_members (board_id, lower(email));

create table assets (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  kind text not null check (kind in ('image','pdf')),
  storage_path text not null, bytes integer not null, sha256 bytea,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table embeds (                           -- tautan video/gambar/PDF luar
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  page_id uuid references board_pages(id) on delete cascade,
  kind text not null check (kind in ('image','video','pdf')),
  url text not null, embed_url text not null, provider text not null,
  x double precision not null default 0, y double precision not null default 0,
  width double precision not null default 480, height double precision not null default 320
);

-- RLS: aktifkan di SEMUA tabel di atas, tanpa kebijakan.
```

Perubahan dari revisi sebelumnya: tidak ada `password_hash`, `auth_codes`, `login_attempts`, maupun `email_outbox`.

### 10.3 Batas data (konstanta di `shared/limits.ts`, diperiksa di server)

| Batas | Nilai awal |
|---|---|
| Item per halaman | 10.000 |
| Titik per goresan | 4.000 |
| Ukuran isi satu halaman | 2 MB (setelah gzip dibuka) |
| Halaman per papan | 100 |
| Koordinat | wajib bilangan terhingga, rentang wajar |
| String (judul, label) | panjang maksimum + buang karakter kontrol |
| Gambar / PDF | 1 MB / 5 MB; tipe dicek dari **isi berkas** (magic bytes), bukan ekstensi |
| Lampiran per papan | 20 berkas dan 50 MB total (titik awal) |
| Papan per akun / undangan per papan | 200 / 50 (titik awal) |

Titik awal; ukur di Fase 3 lalu sesuaikan.

---

## 11. Keamanan (daftar periksa)

Acuan: OWASP ASVS (sasaran Level 2) dan OWASP Top 10.

### 11.1 Alur masuk tanpa sandi (rancangan rinci)

**Mulai: `POST /api/auth/start { email, lang }`**

1. Normalisasi email (pangkas, huruf kecil), validasi bentuk dan panjang ≤ 254.
2. Batas laju (9.5): per IP **dan** per email (mis. maks 10 tantangan/jam/email, jeda 60 detik antar-kirim, 20/jam/IP). Tanpa anti-bot tambahan, seperti v4.
3. Tantangan sebelumnya **tidak dibatalkan**: tetap berlaku sampai kedaluwarsa atau terpakai, sehingga permintaan pihak lain atas email yang sama tidak membuang kode milik pengguna. Setiap peramban hanya bisa mencoba tantangan di cookie-nya sendiri, jadi tantangan aktif ganda tidak memperbesar peluang tebakan.
4. Buat tantangan: `link_token` 32 byte acak, kode 6 digit dari `crypto.randomInt(0, 1_000_000)` (dilengkapi nol di depan), rahasia peramban acak.
5. Simpan hanya **hash**: `sha256(link_token)`, `HMAC(pepper, id || kode)`, `sha256(rahasia peramban)`. Kedaluwarsa **10 menit**.
6. Pasang cookie `__Host-lc` (`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`) berisi id tantangan + rahasia peramban.
7. Kirim email (bagian 12). Jawaban selalu `202` dengan isi yang sama, apa pun email-nya. Karena **setiap email menerima pesan** (akun dibuat saat masuk pertama), tidak ada perbedaan yang bisa dipakai menebak siapa yang terdaftar.

**Pilihan A: kode 6 digit, `POST /api/auth/verify-code { code }`**

- Wajib ada cookie `__Host-lc` yang cocok: **kode hanya diterima dari peramban yang meminta**.
- `attempts` dinaikkan secara atomik pada setiap tebakan (`update … returning`); setelah **5** salah, tantangan mati.
- Perbandingan HMAC dengan `crypto.timingSafeEqual`.
- Berhasil → tandai `consumed_at` (kondisi `consumed_at is null` pada `update`, agar tidak bisa dipakai dua kali serentak) → lanjut ke "Buat sesi".

**Pilihan B: tautan, `POST /api/auth/verify-link { token }`**

- Tautan di email: `https://<domain>/masuk/tautan#t=<link_token>`. Token ada di **fragmen** (`#`), jadi **tidak** terkirim ke server saat membuka halaman, tidak masuk log, tidak ikut di header `Referer`.
- Halaman `/masuk/tautan` memanggil `POST /auth/peek-link { token }` yang hanya mengembalikan **email tujuan** (tidak menandai terpakai; kena pembatas laju per IP; token 256 bit sehingga tidak bisa dipakai menebak). Halaman menampilkan "Masuk sebagai x@y.com?" dan tombol **Lanjutkan masuk**; `verify-link` dikirim lewat `POST` hanya saat tombol ditekan.
- Alasan memakai klik + `POST`, bukan membuka tautan langsung: pemindai email dan pratinjau tautan sering membuka tautan secara otomatis; dengan `POST` yang butuh klik, tautan tidak "terpakai" oleh mesin.
- Tautan boleh dibuka di perangkat lain (mis. email dibaca di ponsel): sesi dibuat di **perangkat tempat tombol ditekan**.
- Berhasil → tandai `consumed_at` seperti di atas → "Buat sesi". Karena tantangan satu, kode di email ikut tidak berlaku (sesuai aturan "pilih salah satu").

**Buat sesi (dipakai kedua pilihan)**

- Cari pengguna menurut email; bila belum ada, **buat** (`email_verified_at = now()`, nama bawaan dari bagian depan email). Undangan papan yang sudah menunggu untuk email itu otomatis berlaku.
- Token sesi acak 256 bit; di DB hanya `sha256`-nya. Cookie `__Host-sid; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=30 hari`. Token baru **selalu** dibuat (tidak ada fiksasi sesi). Hapus cookie `__Host-lc`.
- Kedaluwarsa geser (mis. 30 hari) + batas mutlak (mis. 90 hari).

**Mengapa begini**

| Ancaman | Penangkal |
|---|---|
| Menebak kode 6 digit | 5 tebakan per tantangan, ≤ 10 tantangan/jam/email, kedaluwarsa 10 menit → ≤ 50 tebakan per jam ≈ 50 dari 1.000.000; ditambah batas per IP |
| Basis data bocor | Hanya hash (token) dan HMAC berpepper (kode); sesi juga hash |
| Pemindai email memakai tautan | Token di fragmen + konfirmasi lewat klik/`POST` |
| Tautan bocor lewat log atau `Referer` | Fragmen URL; `Referrer-Policy: no-referrer` di `/masuk/*` |
| Penyerang meminta kode lalu membujuk korban membacakannya | Email menyebut jelas "jangan bagikan kode ini", menampilkan perangkat/waktu permintaan, dan kode hanya diterima dari peramban yang meminta |
| Kiriman email massal (email bombing) | Batas per email dan per IP, jeda kirim ulang (+ Vercel Firewall bila tersedia); tanpa anti-bot, seperti v4 |
| Login CSRF | `POST` dengan pemeriksaan `Origin`/`Sec-Fetch-Site`; token tidak ada di query |
| Login CSRF lewat tautan penyerang (korban masuk ke akun penyerang) | Halaman konfirmasi menampilkan email tujuan sebelum tombol **Lanjutkan masuk** |
| Penguncian akun lewat `/auth/start` berulang | Tantangan lama tidak dibatalkan; batas per email longgar (10/jam) tetapi per IP ketat |
| Pembajakan tautan lewat header `Host` palsu | Alamat tautan dibuat dari **`APP_URL` tetap** (produksi) atau dari variabel yang diatur platform (pratinjau), **bukan** dari `Host` permintaan |

Catatan jujur: kode email tetap bisa dipancing (phishing). Kunci sandi/passkey (WebAuthn) adalah peningkatan sesudah rilis.

### 11.2 Akun dan sesi

- [x] Tidak ada sandi disimpan di mana pun.
- [ ] Halaman "Perangkat saya": lihat dan cabut sesi; keluar dari semua perangkat. *(API daftar dan cabut sesi ada; UI dan "keluar dari semua perangkat" belum)*
- [ ] Hapus akun (`DELETE /auth/me`) dengan konfirmasi ulang lewat tantangan email baru; papan milik pengguna dihapus atau dipindahkan sesuai pilihan yang jelas di UI. *(belum)*
- [ ] Perubahan email akun (bila nanti ada) memakai tantangan ke email **baru** dan pemberitahuan ke email lama. *(belum)*
- [x] Perbandingan rahasia dengan `crypto.timingSafeEqual`. *(`bufferEqual` dan `secureEqual`; belum diuji di mesin pengembang)*
- [ ] Pepper dan rahasia lain hanya di variabel lingkungan Vercel (Production dan Preview terpisah). *(kode hanya membaca env; pengisian di Vercel belum)*
- [x] Cookie `__Host-` mensyaratkan `Secure`: di `vercel dev` (http) pakai nama cadangan tanpa prefix **hanya** saat `NODE_ENV=development`. *(belum diuji di mesin pengembang)*

### 11.3 Permintaan dan akses

- [x] CSRF: `SameSite=Lax` + pemeriksaan `Origin` dan `Sec-Fetch-Site` untuk `POST/PUT/PATCH/DELETE`; permintaan bersesi tanpa kedua header ditolak. *(belum diuji di mesin pengembang)*
- [ ] Otorisasi di **satu tempat** (`authorize(user, board, aksi)`), dites tabel-tabel untuk `owner/editor/viewer/anonim`. *(menunggu papan (Fase 2))*
- [ ] Papan tanpa akses dijawab **404**, bukan 403. *(Fase 2)*
- [ ] Tautan lihat-saja: `/s/:token`, token acak ≥ 192 bit, dapat dicabut, `X-Robots-Tag: noindex`, `Referrer-Policy: no-referrer`. *(header untuk `/s/*` sudah di `vercel.json`; rute belum (Fase 3))*
- [ ] Ukuran badan dibatasi per jalur. *(baru batas global 256 KB; per jalur menyusul)*
- [x] Hindari `req.body` tanpa validasi; tidak ada `eval`, `child_process` dari masukan. *(`validateBody`, larangan `no-eval`; belum diuji di mesin pengembang)*

### 11.4 Frontend dan berkas

- [x] **CSP** (header lewat `vercel.json`, bukan `<meta>`): *(di `vercel.json`; belum diuji di Vercel)*
  `default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data: blob: <host-storage>; font-src 'self'; connect-src 'self' <host-storage>; frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://drive.google.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`
  Sesuaikan host di Fase 0. **Keputusan:** `style-src-attr 'unsafe-inline'` dipakai karena KaTeX menghasilkan atribut `style` inline lewat HTML (CSSOM tidak cukup); risikonya rendah karena hanya atribut, sedangkan `<style>` dan skrip tetap `'self'`. `worker-src 'self' blob:` untuk pdf.js dan service worker. Uji bahwa skrip Vercel Web Analytics tetap jalan (8.6).
- [x] Header lain: HSTS (dengan `includeSubDomains` setelah uji), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`. *(di `vercel.json`; HSTS belum `includeSubDomains`)*
- [ ] Satu pintu untuk HTML rumus: komponen `<Math>`; KaTeX `trust: false`; `dangerouslySetInnerHTML` di tempat lain diblokir ESLint. *(Fase 4)*
- [ ] Parser rumus: hanya simpul dan fungsi daftar putih; tanpa `evaluate`, `import`, `createUnit`; batas panjang dan kedalaman ekspresi. *(Fase 4)*
- [ ] `iframe` lampiran: host daftar putih (klien **dan** server), `sandbox` seminimal mungkin, `referrerpolicy`, tidak pernah `allow-same-origin` bersama `allow-scripts` untuk asal yang sama dengan aplikasi. *(Fase 5)*
- [x] Tidak ada rahasia di bundel (`VITE_*` hanya alamat publik). *(tidak ada `VITE_*` di kode)*
- [ ] **Berkas besar tidak melewati fungsi:** unggah gambar/PDF langsung ke Supabase Storage lewat URL bertanda tangan berumur pendek (fungsi hanya membuat URL); baca juga lewat URL bertanda tangan. *(Fase 5)*
- [ ] Tipe berkas dicek dari isi setelah unggah, nama diganti id acak, **tidak menerima SVG unggahan**. *(Fase 5)*

### 11.5 Operasional

- [ ] Rahasia hanya di variabel lingkungan Vercel; `gitleaks` di CI dan pre-commit. *(`gitleaks` ada di CI; pre-commit belum)*
- [x] `npm audit`, `eslint-plugin-security` di CI; pembaruan dependensi dengan jeda. *(di `security.yml`; belum pernah jalan)*
- [x] Log tanpa kode, token, email lengkap, atau isi papan; ID permintaan untuk penelusuran. *(pino `redact`; email dev hanya dicetak saat `NODE_ENV=development`)*
- [ ] Cadangan DB terjadwal + **uji pemulihan** sebelum rilis. *(belum)*
- [x] `SECURITY.md` berisi cara melapor celah.
- [ ] Pratinjau (Preview) memakai proyek Supabase **terpisah** dari Production. *(belum)*
- [ ] Pelacakan galat: pilih satu (mis. Sentry paket gratis) atau andalkan log Vercel; putuskan di Fase 6. *(Fase 6)*

---

## 12. Email (Nodemailer)

Email adalah **pintu masuk** aplikasi, jadi keandalannya setara dengan keandalan login.

**Pengiriman**

- Email masuk dikirim **langsung dan ditunggu** (`await transporter.sendMail`) dengan batas waktu pendek (mis. 8 detik) dan satu percobaan ulang. Bila gagal, API menjawab galat yang ramah ("Email belum terkirim, coba lagi") dan **tidak** meninggalkan tantangan yang tak bisa dipakai tanpa sepengetahuan pengguna.
- Undangan papan memakai pengirim yang sama; bila gagal, baris `board_members` tetap ada dan tombol **Kirim ulang undangan** tersedia (`invite_sent_at` kosong menandai belum terkirim). Tidak ada antrean latar di v6.0.
- Nodemailer dibuat per instance; kolam koneksi tidak diandalkan antar permintaan.

**Isi email masuk**

- Subjek: "Masuk ke Avanboard" (kode tidak ditaruh di subjek).
- Badan: tombol **Masuk** (tautan) dan **kode 6 digit** dalam huruf besar, "berlaku 10 menit", "jangan bagikan kode ini kepada siapa pun", "jika bukan Anda, abaikan email ini", dan baris perangkat/waktu permintaan (mis. "Chrome di Android, sekitar pukul 14.05 WIB").
- Versi teks polos selalu disertakan; bahasa `id` atau `en` mengikuti pilihan pengguna; semua nilai yang disisipkan di-*escape*.

**Kebersihan pengirim (wajib sebelum rilis)**

- **Penyedia (diputuskan, seperti v4): Gmail + Sandi Aplikasi** lewat Nodemailer (`smtp.gmail.com:465`). Pakai akun Gmail **khusus aplikasi** (Verifikasi 2 Langkah aktif); alamat pengirim = alamat Gmail itu (Gmail memaksa). Batas ±500 email/hari; tiap permintaan masuk = 1 email, jadi pantau pemakaian.
- **Tahap berikutnya (sebelum dipakai lembaga/kelas sungguhan):** pindah ke penyedia SMTP transaksional (mis. Brevo, gratis 300/hari) dengan **domain/subdomain pengirim sendiri** dan SPF, DKIM, DMARC; cukup ganti `SMTP_*`, kode tidak berubah.
- Alamat pengirim tetap (mis. `masuk@domain-anda`); `Reply-To` yang dipantau.
- Pantau tingkat gagal/pantul; peringatan bila kegagalan kirim melonjak (log + `metric` bila tersedia).

**Pengembangan dan tes**

- Tanpa SMTP di `development`: tautan dan kode dicetak ke log, **hanya** bila `NODE_ENV=development`.
- Tes memakai `jsonTransport`; tidak ada pengiriman nyata di CI.

---

## 13. Pengujian, CI/CD, dan deploy

### 13.1 Pengujian

| Lapisan | Alat | Isi |
|---|---|---|
| Logika murni (`engine/`, `math/`) | Vitest | Kamera, geometri, riwayat, grafik, ekspor, skema; tes properti untuk geometri dan riwayat |
| Skema bersama | Vitest | Batas, bentuk papan, contoh papan v4 lolos migrasi |
| Analitik | Vitest | `beforeSend` menyamarkan `/s/<token>`, `/b/<id>`, query, fragmen; daftar peristiwa tetap |
| Komponen | Vitest + Testing Library | Dialog, menu, form masuk |
| API | Vitest + `supertest` + Postgres sungguhan | Otorisasi, tantangan login (kedaluwarsa, 5 tebakan, sekali pakai, kode vs tautan serentak, `peek-link` tidak menandai terpakai, tantangan lama tetap berlaku saat ada permintaan baru), batas laju, bentrok versi, batas data, migrasi dari nol |
| Alur utama | Playwright | Masuk dengan kode → buat papan → tulis → simpan → bagikan → buka sebagai murid (snapshot) → guru menulis lagi → murid menekan Segarkan; masuk dengan tautan (termasuk layar konfirmasi email) |
| Aksesibilitas | `axe` di Playwright | Rute utama |

Tes yang **menjaga aturan** tetap ada tetapi sedikit: pintasan sama dengan Panduan, ukuran bundel landing, pemeriksaan CSS (7.6).

### 13.2 CI (GitHub Actions)

`ci.yml`: Node → `npm ci` → lint → tipe (semua paket) → Vitest → `check-css` → build → Postgres service container untuk tes API.
`security.yml`: `gitleaks`, `npm audit`; jadwal mingguan.
Pemeriksaan wajib lulus sebelum gabung ke `main`. Commit memakai Conventional Commits. Deploy lewat integrasi Git Vercel (pratinjau tiap PR, produksi dari `main`).

### 13.3 Deploy di Vercel (satu proyek, satu domain)

**Opsi 1 (disarankan): Vercel Services** (status **Beta** saat rencana ini ditulis; periksa lagi di dokumentasi).

```json
{
  "services": {
    "frontend": {
      "root": "apps/web",
      "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
    },
    "backend": {
      "root": "apps/api"
    }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": { "service": "backend" } },
    { "source": "/(.*)", "destination": { "service": "frontend" } }
  ],
  "headers": [
    { "source": "/(.*)", "headers": [
      { "key": "Content-Security-Policy", "value": "…lihat 11.4…" },
      { "key": "Strict-Transport-Security", "value": "max-age=31536000" },
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
      { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
    ] }
  ]
}
```

Hal yang harus diuji di Fase 0 (bukan diasumsikan):

- Layanan menerima **jalur asli** (`/api/...`), jadi rute Express dipasang di bawah `/api`.
- Rewrite SPA tidak menimpa HTML per rute (`/panduan/index.html`, dll.) yang dibuat saat build, atau sebaliknya; kalau bentrok, atur ulang.
- Header (CSP dll.) tampil pada respons web **dan** API; `/api/*` mendapat `Cache-Control: no-store` untuk jawaban pribadi.
- Pratinjau memakai alamat relatif (`/api`), jadi tiap pratinjau memanggil dirinya sendiri.
- Contoh `vercel.json` di atas **belum diverifikasi** untuk: `rewrites` di dalam layanan `frontend` (dokumentasi yang dibaca hanya menunjukkan `rewrites` tingkat atas), kebutuhan field `framework` untuk Vite, dan fallback SPA. Sesuaikan dengan hasil uji.
- Build `packages/shared` (workspace) ikut terbundel ke layanan `apps/api` dan `apps/web`.
- Ketersediaan di **Hobby**: region `sin1` dan jumlah aturan Firewall.

**Opsi 2 (cadangan, stabil): proyek tunggal klasik.** Build Vite menjadi `outputDirectory`; Express dipasang sebagai fungsi di `api/` (ekspor bawaan) dengan rewrite `/api/(.*)` → fungsi itu. Perlu penyesuaian monorepo (build `shared` dan `web` sebelum fungsi dibundel). Dipakai bila Services Beta bermasalah.

**Lain-lain:**

- Domain sendiri ditambahkan ke proyek; `APP_URL` = `https://<domain>`.
- Variabel lingkungan dipisah Production/Preview/Development: `DATABASE_URL` (pooler transaksi), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_*`, `AUTH_PEPPER`, `CRON_SECRET`, `APP_URL`. Tidak ada `VITE_*` rahasia.
- Region fungsi `sin1`; Supabase di Singapura.
- Pekerjaan terjadwal harian (9.6) didaftarkan di `vercel.json`/Schedules.
- **Rencana Vercel (diputuskan):** **Hobby** untuk pengembangan dan uji. Hobby ditujukan untuk penggunaan non-komersial dan batasnya keras (mis. 50.000 peristiwa analitik/bulan; pengumpulan berhenti setelah terlewati). **Pro wajib sebelum Avanboard dipakai lembaga/komersial** atau lalu lintas tumbuh; naikkan Supabase ke paket berbayar pada saat yang sama.

### 13.4 Daftar periksa rilis

- [ ] Migrasi diterapkan; uji pemulihan cadangan berhasil.
- [ ] Email masuk tiba dalam beberapa detik di Gmail, Outlook, Yahoo, dan email sekolah; tidak masuk spam; SPF/DKIM/DMARC lulus.
- [ ] Kode dan tautan sama-sama berhasil; keduanya tidak bisa dipakai dua kali; 5 tebakan salah mematikan tantangan. *(kode dan tes ditulis; belum dijalankan)*
- [ ] Halaman konfirmasi tautan menampilkan email tujuan; `peek-link` tidak membuat tautan hangus; permintaan baru tidak membatalkan kode lama. *(kode dan tes ditulis; belum dijalankan)*
- [ ] Paket Vercel Pro (dan Supabase berbayar) aktif bila dipakai lembaga/komersial.
- [ ] CSP aktif tanpa galat di konsol pada semua rute (termasuk skrip analitik).
- [ ] Analitik tidak mencatat token `/s/...` atau id papan (uji di dasbor dengan tautan lihat-saja sungguhan).
- [ ] Anggaran bundel terpenuhi; Lighthouse (mobile) ≥ 90 pada landing.
- [ ] `check-css`, tes, dan pemindaian keamanan hijau.
- [ ] `LICENSE` (MIT) ada; lisensi font disertakan. *(`LICENSE` ada; lisensi font belum)*
- [ ] Privasi dan Syarat: tidak menyebut AI/Gemini; menyebut Vercel Web Analytics, Supabase, dan penyedia email; cek kewajiban UU Pelindungan Data Pribadi (pengguna di Indonesia, murid kemungkinan di bawah umur).
- [ ] `.env` tidak ada di riwayat git (`gitleaks` bersih).

---

## 14. Peta fitur v4 → v6

| Fitur v4 | Keputusan v6 | Fase |
|---|---|---|
| Pena, stabilo, bentuk, arsir, penghapus, pilih, urungkan | Pertahankan (pindah logika murni + tes) | 2 |
| Kertas dan tema (terang, gelap, hijau) | Pertahankan, lewat token `data-tone` | 2 |
| Halaman ganda, urutan halaman | Pertahankan, disimpan per halaman | 2–3 |
| **Luruskan bentuk otomatis** | **Pertahankan** (geometri lokal, bukan AI) | 2 |
| Laser, penolakan telapak, Pena saja | Pertahankan | 2 |
| Tulis LaTeX + templat | Pertahankan | 4 |
| Grafik hidup, slider parameter, titik penting, arsiran | Pertahankan | 4 |
| Materi Transformasi Geometri | Pertahankan | 4–5 |
| Mode Mengajar | Pertahankan | 5 |
| Lampiran gambar, PDF (bisa ditulisi), video tautan | Pertahankan; video unggahan tetap tidak ada | 5 |
| Tangkap halaman PDF jadi gambar | Pertahankan | 5 |
| Akun email + sandi, verifikasi, lupa sandi | **Ganti:** masuk tanpa sandi (tautan atau kode) | 1 |
| Undang lewat email, peran viewer/editor | Pertahankan (+ kirim ulang undangan) | 3 |
| Tautan lihat-saja (`/board?share=`) | **Ubah** jadi `/s/:token`; snapshot + Segarkan + cek versi saat tab aktif (**tanpa polling**) | 3 |
| Dashboard: favorit, dibagikan, sampah, gambar mini | Pertahankan | 3 |
| Salinan lokal IndexedDB + pemulihan | Pertahankan | 3 |
| PWA | Pertahankan (`vite-plugin-pwa`) | 5 |
| Panduan, pintasan, i18n id/en | Pertahankan | 5 (kerangka sejak 0) |
| Ekspor PNG/PDF | **Tingkatkan:** memuat rumus dan grafik (batasan v4) | 5 |
| `@vercel/analytics` | **Pertahankan dengan penyamaran URL** dan daftar peristiwa tetap | 0 dan 6 |
| Kelas langsung (realtime) | **Setelah rilis pertama** | Pasca-rilis |
| **Rapikan tulisan tangan → LaTeX (Gemini)** | **BUANG** | — |

### Daftar pembuangan AI (jangan dipindahkan)

- **Frontend:** `api/recognize.ts`, `components/TidyProgress.tsx`, `engine/tidy.ts`, `engine/tidyPlan.ts` (+ tesnya), tombol/menu "Rapikan" di `BoardMenu.tsx`, `SelectTool.tsx`, `SelectionBar.tsx`, `GraphEditor.tsx` bila terkait, antrean Rapikan offline, pintasan terkait di `useShortcuts.ts`, teks di `landing/claims*.ts`, `legal/content*.ts` (menyebut Gemini), `seo.ts`, topik Rapikan di `guide/`.
- **Backend:** `modules/recognition/*`, `lib/llm.ts`, `GEMINI_*` di `env.ts` dan `.env.example`, dependensi `@google/genai`.
- **Periksa dulu sebelum membuang:** `engine/latexText.ts` dan `engine/exportInk.ts` (mungkin dipakai bersama).
- **Tetap dipindahkan:** `engine/straighten.ts` + `straighten.test.ts` (luruskan bentuk, bukan AI).

### Aturan memindahkan logika murni

1. Pindahkan **hanya** berkas TS tanpa import React/DOM (kecuali Canvas API yang memang inti).
2. Tes ikut dipindahkan dan harus hijau **sebelum** dipasang ke UI baru.
3. Ganti nama pengenal yang basi; hapus kode mati; patuhi batas 300 baris (pecah bila lebih).
4. Komponen React, CSS, toko Zustand, dan seluruh kode auth v4 **tidak** dipindahkan; ditulis ulang sesuai aturan v6.
5. Papan contoh dari v4 dijadikan fixture untuk memastikan data lama terbuka.

---

## 15. Fase kerja dan kriteria selesai

> Perkiraan kasar untuk satu pengembang; v4 butuh sekitar 110 commit. Sesuaikan dengan waktu yang tersedia.

### Fase 0: Fondasi (4 sampai 6 hari)

- [x] Repo, workspaces, `.nvmrc`, `.npmrc`, `.editorconfig`, **`LICENSE` (MIT)**.
- [x] `packages/shared`: kerangka skema Zod dan batas.
- [x] `apps/web`: Vite + React + TS strict + Tailwind, **`app.css` dan semua pagar CSS (7.6)**, ESLint, Prettier, Vitest, Playwright, kerangka i18n, pembungkus analitik + tesnya. *(`check-css` dan `check-structure` bersih; lint, tipe, tes belum dijalankan)*
- [x] `apps/api`: Express 5 + TS, config zod, pino, helmet, `/healthz` dan `/readyz`, Kysely, `node-pg-migrate`, pembatas laju Postgres. *(belum diuji di mesin pengembang)*
- [ ] **Vercel:** satu proyek, `vercel.json` (Services + header + CSP), domain, variabel lingkungan, region `sin1`; uji semua butir di 13.3 (termasuk ketersediaan di Hobby dan perilaku jeda Supabase). *(`vercel.json` ada; uji di Vercel belum)*
- [ ] Supabase dev dan staging + role `avan_app` + pooler transaksi; uji koneksi dari fungsi Vercel. *(skrip `roles.sql` dan panduan ada; akun belum)*
- [ ] CI hijau (kosong tapi lengkap); akun Gmail khusus + Sandi Aplikasi disiapkan; uji kirim dari fungsi Vercel. *(`ci.yml` dan `security.yml` ada; belum pernah jalan; Gmail belum)*
- [ ] **Selesai bila:** `npm run check` hijau; pratinjau Vercel menampilkan halaman kosong ber-CSP tanpa galat; `/api/readyz` menjawab dari DB di produksi; skrip analitik tidak diblokir CSP. *(belum terbukti)*

### Fase 1: Masuk tanpa sandi (1 sampai 1,5 minggu)

- [x] `login_challenges`, `sessions`, `rate_limits`; endpoint `start`, `verify-code`, `peek-link`, `verify-link`, `logout`, `me`, `sessions`. *(migrasi 001 dan 002 lulus di Postgres 16 lokal; API belum diuji)*
- [x] Email masuk (id/en) lewat Nodemailer; halaman `/masuk` dan `/masuk/tautan`; penjaga rute; pembersihan terjadwal. *(halaman `/masuk`, `/masuk/tautan`, penjaga rute, cleanup ada; belum diuji)*
- [ ] **Selesai bila:** semua skenario 11.1 punya tes (kedaluwarsa, 5 tebakan, sekali pakai, kode dan tautan serentak, kode dari peramban lain ditolak, batas laju, `peek-link`, tantangan lama tetap berlaku); Playwright lulus untuk kedua jalur; email tiba di setidaknya tiga penyedia berbeda. *(tes ditulis, belum jalan; Playwright memakai API tiruan; email di tiga penyedia belum)*

### Fase 2: Papan inti (2 sampai 3 minggu)

- Port `engine/` (kamera, pena, bentuk, penghapus, pilih, riwayat, laser, halaman, kertas, tema, **luruskan bentuk**).
- Toolbar dan menu dengan komponen `ui/` (Tailwind saja).
- Mode coba `/board` tanpa akun, simpan lokal.
- **Selesai bila:** menulis lancar di tablet berpena dan ponsel; tes engine hijau; tidak ada berkas > 300 baris; tidak ada CSS di luar `app.css`.

### Fase 3: Simpan, dashboard, berbagi (2 minggu)

- CRUD papan dan halaman, `If-Match`, layar bentrok, IndexedDB write-ahead.
- Dashboard (favorit, dibagikan, sampah, gambar mini), undang anggota (+ kirim ulang), tautan lihat-saja `/s/:token` (snapshot + Segarkan + cek versi saat tab aktif, tanpa polling), hapus akun.
- **Selesai bila:** tes otorisasi tabel lulus; dua tab mengedit papan yang sama menghasilkan layar bentrok yang benar; murid membuka tautan tanpa login; token tidak muncul di analitik.

### Fase 4: Rumus dan grafik (2 sampai 3 minggu)

- `<Math>` + KaTeX aman; editor LaTeX + templat.
- Port `graph/`; parser rumus terbatas; panel grafik; grafik tanpa filter pembalik.
- Materi Transformasi Geometri.
- **Selesai bila:** tes grafik v4 yang relevan lulus di v6; tes keamanan parser (masukan jahat ditolak) lulus; landing tidak memuat KaTeX/JSXGraph.

### Fase 5: Lampiran, Mode Mengajar, PWA, panduan (2 minggu)

- Unggah lewat URL bertanda tangan langsung ke Storage, validasi isi berkas, PDF reader dan tangkap halaman.
- Daftar putih embed + sandbox minimal + CSP `frame-src`.
- Mode Mengajar, PWA, Panduan, pintasan, ekspor PNG/PDF memuat rumus dan grafik.
- **Selesai bila:** unggahan palsu (ekstensi bohong) ditolak; ekspor memuat rumus dan grafik; Lighthouse PWA lulus; `/api/*` tidak di-cache service worker.

### Fase 6: Pengerasan dan rilis (1 sampai 2 minggu)

- Uji beban sederhana (mis. 1 guru + 40 murid membuka tautan bersamaan lalu menekan Segarkan) terhadap batas koneksi DB dan fungsi.
- Audit seluruh daftar periksa keamanan (bagian 11) dan uji pemulihan DB.
- Teks Privasi/Syarat final, `SECURITY.md`, README, daftar periksa rilis 13.4.
- **Selesai bila:** semua kotak daftar periksa rilis tercentang.

### Pasca-rilis: Kelas langsung

- Vercel Functions dapat menahan koneksi SSE/WebSocket, tetapi sambungan guru dan murid bisa mendarat di instance berbeda. Pesan harus disebarkan lewat **bus bersama** (mis. Supabase Realtime Broadcast, atau pola lain yang dipilih saat itu), bukan memori fungsi.
- Tombol Segarkan tetap jadi cadangan; lencana status.
- Dikerjakan hanya setelah Fase 6 selesai.

---

## 16. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Email tertunda atau masuk spam | Pengguna tidak bisa masuk | Gmail akun khusus untuk awal; SMTP transaksional + domain sendiri + SPF/DKIM/DMARC sebelum dipakai lembaga; sesi 30 hari mengurangi frekuensi masuk; pesan galat dan "kirim ulang" yang jelas |
| Penyedia SMTP gangguan | Tidak ada yang bisa masuk baru | Pantau kegagalan; siapkan penyedia cadangan yang bisa diganti lewat variabel lingkungan |
| Kuota Gmail (±500/hari) habis, termasuk dihabiskan pihak lain lewat `/auth/start` (tanpa anti-bot) | Pengguna tidak bisa masuk hari itu | Batas per IP/email; pantau pemakaian; bila terjadi, tambah anti-bot (Turnstile/BotID) atau pindah ke SMTP transaksional; sesi 30 hari mengurangi frekuensi masuk |
| Vercel Services masih Beta | Perilaku atau harga berubah | Opsi 2 (proyek klasik) sudah dirancang; uji di Fase 0; kunci versi CLI |
| Koneksi DB habis saat lonjakan (banyak instance) | Galat 5xx | Pooler transaksi, pool kecil per instance, kueri singkat; uji beban Fase 6 |
| Batas Hobby (non-komersial, kuota analitik) | Layanan atau analitik berhenti; pelanggaran ketentuan bila dipakai komersial | Hobby hanya untuk pengembangan/uji; Pro sebelum dipakai lembaga; pantau pemakaian |
| Tab murid menampilkan papan basi (tanpa polling) | Murid melihat isi lama | Lencana "Ada pembaruan" saat tab aktif + tombol Segarkan; realtime pasca-rilis |
| Badan permintaan Vercel ~4,5 MB | Simpan/unggah gagal | Halaman ≤ 2 MB; berkas lewat URL bertanda tangan langsung ke Storage |
| Memindahkan logika v4 membawa kebiasaan lama | CSS atau struktur lama menyusup | Pindahkan **hanya** TS murni + tesnya (bagian 14); komponen ditulis ulang |
| Supabase gratis menjeda proyek | Situs mati diam-diam | Pekerjaan harian menjaga aktivitas (verifikasi di Fase 0); paket berbayar sebelum dipakai kelas sungguhan |
| CSP merusak embed atau analitik | Video/analitik tidak jalan | Uji CSP sejak Fase 0, daftar host eksplisit |
| CSP `style-src` vs atribut `style` (KaTeX, variabel CSS) | Rumus/posisi dinamis rusak | Diputuskan: `style-src-attr 'unsafe-inline'`; uji di Fase 0 |
| Skema halaman berubah di tengah jalan | Papan lama tidak terbuka | `schemaVersion` + migrasi eksplisit + fixture papan v4 |
| Kinerja kanvas di perangkat lemah | Pena tersendat | Anggaran frame, profil di tablet murah sejak Fase 2 |
| Kode email dipancing (phishing) | Akun diambil alih | Peringatan di email, kode terikat peramban, perangkat tampil di email; passkey pasca-rilis |
| Cakupan membengkak | Rilis molor | Fitur "nanti" (realtime, passkey) tidak masuk sebelum Fase 6 selesai |

---

## 17. Keputusan dan pertanyaan sisa

### Sudah diputuskan

| Hal | Keputusan |
|---|---|
| Backend | Express 5 + TypeScript, stateless, di Vercel |
| Hosting | Vercel, satu proyek, satu domain (Services; cadangan: proyek klasik) |
| Email | Nodemailer, kirim langsung, tanpa antrean latar; SMTP: **Gmail** (Sandi Aplikasi, seperti v4) |
| Login | Email saja: tautan **atau** kode 6 digit, kedaluwarsa 10 menit, tanpa sandi |
| Frontend | React terbaru (19.x) + Zustand |
| Luruskan bentuk otomatis | Tetap ada (bukan AI) |
| Logika murni v4 | Boleh dipindah (aturan di bagian 14) |
| Analitik | Vercel Web Analytics dengan penyamaran URL |
| Realtime | Setelah rilis pertama |
| Lisensi | MIT |
| AI | Dibuang seluruhnya |
| Paket Vercel | Hobby untuk pengembangan/uji; Pro sebelum dipakai lembaga/komersial |
| Pemantauan murid | Tanpa polling: snapshot + Segarkan + cek versi saat tab aktif |
| Tautan masuk | Halaman konfirmasi menampilkan email tujuan (`peek-link`) |
| Tantangan login | Tantangan lama tidak dibatalkan; tanpa anti-bot (seperti v4), hanya pembatas laju |
| CSP gaya | `style-src-attr 'unsafe-inline'`, `worker-src 'self' blob:` |
| Vercel Services (Beta) | Dipakai; opsi 2 (proyek klasik) sebagai cadangan |
| Migrasi data v4 | Tidak ada; papan v4 hanya fixture uji |
| Pengirim email | Nodemailer + SMTP Gmail akun khusus; bisa diganti lewat `SMTP_*` (mis. Brevo nanti) |

### Pertanyaan sisa

Tidak ada pertanyaan terbuka. **Prasyarat sebelum Fase 0:** akun GitHub, Vercel, dan Supabase; satu akun Gmail khusus aplikasi dengan Verifikasi 2 Langkah dan Sandi Aplikasi. Domain sendiri **opsional** di awal (alamat `*.vercel.app` cukup untuk uji; `APP_URL` mengikuti).
