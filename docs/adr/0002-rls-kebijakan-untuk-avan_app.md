# ADR 0002: RLS dengan kebijakan khusus untuk role avan_app

- Tanggal: 7 Desember 2026
- Status: diputuskan (mengoreksi rencana rev3, bagian 10.1)

Rencana menulis "RLS aktif di semua tabel, **tanpa kebijakan**" dan Express memakai role
`avan_app`. Kedua hal itu tidak cocok: role biasa yang tidak `BYPASSRLS` **tidak bisa
membaca atau menulis apa pun** pada tabel ber-RLS tanpa kebijakan.

Keputusan: RLS tetap aktif di semua tabel, tetap tanpa kebijakan untuk `anon` dan
`authenticated` (kunci publik Supabase = tertutup), dan setiap tabel diberi **satu kebijakan
`app_all ... to avan_app using (true) with check (true)`** di migrasinya. Tidak perlu hak
`BYPASSRLS` (yang sulit diberikan di Supabase). Setiap migrasi tabel baru wajib menyertakan
`enable row level security`, `grant`, dan kebijakan itu (lihat `001_rate_limits.sql`).
