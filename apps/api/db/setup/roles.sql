-- Jalankan SEKALI per database, SEBELUM migrasi, sebagai pemilik (postgres):
--   psql "$MIGRATE_DATABASE_URL" -v app_password='<sandi-kuat>' -f db/setup/roles.sql
-- Di pooler Supabase, nama pengguna menjadi: avan_app.<project-ref>
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'avan_app') then
    create role avan_app login nosuperuser nocreatedb nocreaterole noinherit;
  end if;
end
$$;

alter role avan_app with password :'app_password';
alter role avan_app set statement_timeout = '15s';
