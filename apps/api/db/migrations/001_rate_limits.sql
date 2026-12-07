-- Up Migration
create table if not exists rate_limits (
  key          text        not null,
  window_start timestamptz not null,
  count        integer     not null default 0,
  primary key (key, window_start)
);
create index if not exists rate_limits_window_idx on rate_limits (window_start);

-- RLS aktif tanpa kebijakan untuk anon/authenticated = tertutup bagi kunci publik.
alter table rate_limits enable row level security;

-- Role aplikasi (db/setup/roles.sql) tidak bypass RLS, jadi diberi kebijakan sendiri.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'avan_app') then
    grant usage on schema public to avan_app;
    grant select, insert, update, delete on rate_limits to avan_app;
    drop policy if exists app_all on rate_limits;
    create policy app_all on rate_limits for all to avan_app using (true) with check (true);
  end if;
end
$$;

-- Down Migration
drop table if exists rate_limits;
