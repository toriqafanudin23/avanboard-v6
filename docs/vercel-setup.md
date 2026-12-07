# Menyiapkan Vercel (Fase 0d)

1. Import repo GitHub sebagai **satu** proyek. Root Directory = akar repo. Vercel Services
   (Beta) membaca `services` di `vercel.json`.
2. Variabel lingkungan (Production dan Preview dipisah; Preview ke proyek Supabase dev):
   `DATABASE_URL`, `DATABASE_CA` (opsional), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`,
   `SMTP_FROM`, `AUTH_PEPPER`, `CRON_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
   `APP_URL` (Production = alamat sebenarnya; Preview dikosongkan, dipakai `VERCEL_URL`).
   Buat rahasia dengan `openssl rand -hex 32`.
3. Dasbor > Analytics: aktifkan **Web Analytics**.
4. Deploy pratinjau, lalu jalankan daftar uji di bawah. Catat hasilnya di PR.

## Daftar uji pratinjau (rencana 13.3)

Ganti `$URL` dan `$CRON`. Pratinjau terlindungi Deployment Protection: tambahkan
`-H "x-vercel-protection-bypass: ..."` atau uji dari peramban yang sudah masuk.

| # | Uji | Harapan |
|---|---|---|
| 1 | `curl -i $URL/` | 200, header `content-security-policy` ada |
| 2 | `curl -i $URL/api/healthz` | 200 `{"ok":true}`, ada CSP dan `cache-control: no-store` |
| 3 | `curl -i $URL/api/readyz` | 200 (DB tersambung lewat pooler) |
| 4 | `curl -i $URL/tidak-ada` | halaman 404 aplikasi (fallback SPA), bukan 404 Vercel |
| 5 | `curl -H "Authorization: Bearer $CRON" $URL/api/jobs/diag` | `node` terisi, `region` = sin1, `ip` = IP Anda (bukan IP Vercel) |
| 6 | `curl -X POST -H "Authorization: Bearer $CRON" $URL/api/jobs/smtp-test` | 200 dan email tiba di kotak masuk |
| 7 | `curl -X POST -H "Authorization: Bearer $CRON" $URL/api/jobs/cleanup` | 200 `{"ok":true,...}` |
| 8 | Buka `$URL` di Chrome, konsol DevTools | tanpa galat CSP; di Network ada `/_vercel/insights/script.js` 200 |
| 9 | Dasbor Vercel > Settings > Cron/Schedules | jadwal `cleanup` terdaftar |
| 10 | Dasbor > Deployments > Functions | wilayah fungsi `sin1` (Hobby boleh memilih?) |

Hal yang sering salah dan perbaikannya: lihat `docs/adr/0003-bundling-fungsi-express.md`.
Bila `diag` menunjukkan `ip` bukan IP klien, ubah `TRUST_PROXY_HOPS` (0, 1, 2) sampai benar,
karena pembatas laju per IP bergantung padanya.

Toolbar Vercel di pratinjau (vercel.live) diblokir CSP; matikan toolbar di pengaturan
proyek, atau terima galat konsol di pratinjau.
