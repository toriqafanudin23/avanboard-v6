-- Up Migration
-- Fase 1: akun, tantangan masuk (tautan + kode), sesi. Rencana 10.2 dan 11.1.
-- Hanya hash yang disimpan: token tautan, kode (HMAC berpepper), rahasia peramban, token sesi.

create table if not exists users (
  id                uuid        primary key default gen_random_uuid(),
  email             text        not null,
  name              text        not null,
  email_verified_at timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  deleted_at        timestamptz
);
create unique index if not exists users_email_key on users (lower(email));

create table if not exists login_challenges (
  id              uuid        primary key default gen_random_uuid(),
  email           text        not null,
  link_token_hash bytea       not null unique,
  code_hash       bytea       not null,
  browser_hash    bytea       not null,
  attempts        smallint    not null default 0,
  lang            text        not null default 'id' check (lang in ('id', 'en')),
  ip_prefix       text,
  user_agent      text,
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null,
  consumed_at     timestamptz
);
create index if not exists login_challenges_email_idx on login_challenges (email, created_at desc);
create index if not exists login_challenges_expires_idx on login_challenges (expires_at);

create table if not exists sessions (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references users (id) on delete cascade,
  token_hash   bytea       not null unique,
  user_agent   text,
  ip_prefix    text,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null
);
create index if not exists sessions_user_idx on sessions (user_id, created_at desc);
create index if not exists sessions_expires_idx on sessions (expires_at);

-- RLS aktif tanpa kebijakan untuk anon/authenticated = tertutup bagi kunci publik.
alter table users enable row level security;
alter table login_challenges enable row level security;
alter table sessions enable row level security;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'avan_app') then
    grant usage on schema public to avan_app;
    grant select, insert, update, delete on users, login_challenges, sessions to avan_app;
    drop policy if exists app_all on users;
    create policy app_all on users for all to avan_app using (true) with check (true);
    drop policy if exists app_all on login_challenges;
    create policy app_all on login_challenges for all to avan_app using (true) with check (true);
    drop policy if exists app_all on sessions;
    create policy app_all on sessions for all to avan_app using (true) with check (true);
  end if;
end
$$;

-- Down Migration
drop table if exists sessions;
drop table if exists login_challenges;
drop table if exists users;
