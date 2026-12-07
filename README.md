# Avanboard v6

Papan tulis matematika: cepat, aman, mudah dirawat.

- Rencana lengkap: `docs/RENCANA-AVANBOARD-V6-rev3.md`
- Keputusan: `docs/adr/`
- Status Fase 0: `docs/fase-0-selesai.md`

## Mulai

```bash
nvm use                       # Node 24 (lihat .nvmrc)
npm install
npm run versions -- --fix     # pastikan semua versi terkunci benar-benar ada
npm run format
npm run check                 # lint + tipe + tes + pagar CSS + pagar struktur
cp .env.example .env          # isi nanti; lihat docs/supabase-setup.md
npm run dev                   # web :5173 dan api :3001 (proxy /api)
```

## Struktur

- `packages/shared`: skema Zod, tipe, batas (dipakai web dan api)
- `apps/web`: frontend Vite + React + Tailwind (satu berkas gaya: `src/styles/app.css`)
- `apps/api`: backend Express 5, stateless, jalan di Vercel
- `scripts/`: pagar CSS dan struktur, `versions.mjs`, `dev.mjs`
- `tools/eslint-plugin-avan`: aturan ESLint kustom
- `vercel.json`: Services, CSP, header, jadwal pembersihan

## Aturan inti

1. Gaya hanya di `app.css` + kelas utilitas. Tidak ada `!important`, `@apply`, warna liar.
2. Keadaan server hanya di Postgres (tanpa variabel modul, tanpa `setInterval`).
3. Bentuk data ditulis sekali di `packages/shared`.
4. Berkas maksimum 300 baris (peringatan) / 500 (galat).
