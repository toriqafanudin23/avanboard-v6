# Fase 0: kriteria selesai dan status

| Kriteria rencana | Cara memeriksa | Status |
|---|---|---|
| `npm run check` hijau | jalankan di komputer | perlu dijalankan |
| Pratinjau Vercel: halaman kosong ber-CSP tanpa galat | `docs/vercel-setup.md` uji 1, 8 | perlu akun Vercel |
| `/api/readyz` menjawab dari DB di produksi | uji 3 | perlu akun Supabase dan Vercel |
| Skrip analitik tidak diblokir CSP | uji 8 | perlu Vercel |
| Gmail: kirim dari fungsi Vercel | uji 6 | perlu Sandi Aplikasi |
| Pagar CSS aktif sebelum komponen pertama | `npm run check:css`, ESLint | ada |
| CI hijau (kosong tapi lengkap) | dorong ke GitHub | perlu repo GitHub |

## Urutan kerja pertama kali
```bash
nvm use
npm install
npm run versions -- --fix     # ganti versi yang tidak ada di npm, lalu npm install lagi
npm run format                # sekali, supaya format:check di CI hijau
npm run check
```
