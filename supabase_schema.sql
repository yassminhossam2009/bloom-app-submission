-- Bloom Opportunities — Supabase Anonymous Auth User Data Schema & RLS
-- Safe to run in Supabase SQL Editor (idempotent; does not drop existing data).
--
-- IMPORTANT BEFORE RUNNING:
-- 1. In Supabase Dashboard: Authentication -> Sign In / Providers -> Anonymous Sign-Ins
--    Toggle "Allow anonymous sign-ins" ON and click Save.
-- 2. If you already created public.profiles earlier with a `text` id column and it is empty,
--    this script will upgrade `id` to `uuid` so it links cleanly to `auth.users(id)`.

create extension if not exists pgcrypto;

-- 1. Ensure `public.profiles` exists and uses `uuid` linked to `auth.users(id)`
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  age integer,
  gender text check (gender is null or gender in ('Female', 'Male')),
  location text not null default '',
  qualifications text[] not null default '{}',
  hobbies text[] not null default '{}',
  other_interests text not null default '',
  interests text[] not null default '{}',
  extracurriculars text[] not null default '{}',
  desired_types text[] not null default '{}',
  notifications_enabled boolean not null default true,
  onboarding_complete boolean not null default false,
  theme text not null default 'pastel-mix' check (theme in ('pastel-mix', 'warm', 'cool')),
  dark_mode boolean not null default false,
  privacy_mode boolean not null default false,
  language text not null default 'en' check (language in ('en', 'ar')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If `public.profiles` already existed from an earlier setup, safely upgrade its schema
do $$
declare
  id_data_type text;
  row_count bigint;
begin
  select data_type into id_data_type
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'profiles'
    and column_name = 'id';

  if id_data_type is not null and id_data_type <> 'uuid' then
    execute 'select count(*) from public.profiles' into row_count;
    if row_count = 0 then
      alter table public.profiles alter column id type uuid using id::uuid;
    else
      raise exception 'public.profiles already contains % row(s) with non-uuid id values (%). Please migrate or clear those rows before linking id to auth.users(id).', row_count, id_data_type;
    end if;
  end if;

  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'profiles'
      and c.contype = 'f'
      and c.confrelid = 'auth.users'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_id_fkey
      foreign key (id) references auth.users(id) on delete cascade;
  end if;
end $$;

-- Ensure all profile columns exist if the table was created earlier with fewer columns
alter table public.profiles add column if not exists name text not null default '';
alter table public.profiles add column if not exists age integer;
alter table public.profiles add column if not exists gender text;
alter table public.profiles add column if not exists location text not null default '';
alter table public.profiles add column if not exists qualifications text[] not null default '{}';
alter table public.profiles add column if not exists hobbies text[] not null default '{}';
alter table public.profiles add column if not exists other_interests text not null default '';
alter table public.profiles add column if not exists interests text[] not null default '{}';
alter table public.profiles add column if not exists extracurriculars text[] not null default '{}';
alter table public.profiles add column if not exists desired_types text[] not null default '{}';
alter table public.profiles add column if not exists notifications_enabled boolean not null default true;
alter table public.profiles add column if not exists onboarding_complete boolean not null default false;
alter table public.profiles add column if not exists theme text not null default 'pastel-mix';
alter table public.profiles add column if not exists dark_mode boolean not null default false;
alter table public.profiles add column if not exists privacy_mode boolean not null default false;
alter table public.profiles add column if not exists language text not null default 'en';
alter table public.profiles add column if not exists data jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- 2. Saved Opportunities (bookmarks linked to the user's profile ID)
create table if not exists public.saved_opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  opportunity_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, opportunity_id)
);

-- 3. Saved Resources (bookmarked resource guides linked to the user's profile ID)
create table if not exists public.saved_resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  resource_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, resource_id)
);

-- 4. Custom Opportunities (user-added / custom opportunities linked to the user's profile ID)
create table if not exists public.custom_opportunities (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  id text not null,
  title text not null,
  organization text not null default 'Organization',
  type text not null,
  summary text not null default '',
  eligibility text not null default 'Open to eligible applicants',
  deadline text not null default 'Ongoing',
  link text not null default '#',
  location text not null default 'Worldwide',
  tags text[] not null default '{}',
  is_scouted boolean not null default false,
  source_url text,
  source_title text not null default 'Official Website',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Helpful indexes for fast per-user lookups
create index if not exists idx_saved_opportunities_user_id on public.saved_opportunities(user_id);
create index if not exists idx_saved_resources_user_id on public.saved_resources(user_id);
create index if not exists idx_custom_opportunities_user_id on public.custom_opportunities(user_id);

-- Automatic `updated_at` timestamp trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_custom_opportunities_updated_at on public.custom_opportunities;
create trigger trg_custom_opportunities_updated_at
  before update on public.custom_opportunities
  for each row execute function public.set_updated_at();

-- 5. Enable Row Level Security (RLS) on all user tables
alter table public.profiles enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.saved_resources enable row level security;
alter table public.custom_opportunities enable row level security;

-- NOTE: Supabase Anonymous Auth users receive the `authenticated` Postgres role
-- with their unique anonymous UUID in `auth.uid()`.

-- Policies for `public.profiles`
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can delete own profile" on public.profiles;
create policy "Users can delete own profile"
  on public.profiles for delete
  to authenticated
  using (auth.uid() = id);

-- Policies for `public.saved_opportunities`
drop policy if exists "Users can view own saved opportunities" on public.saved_opportunities;
create policy "Users can view own saved opportunities"
  on public.saved_opportunities for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own saved opportunities" on public.saved_opportunities;
create policy "Users can insert own saved opportunities"
  on public.saved_opportunities for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own saved opportunities" on public.saved_opportunities;
create policy "Users can delete own saved opportunities"
  on public.saved_opportunities for delete
  to authenticated
  using (auth.uid() = user_id);

-- Policies for `public.saved_resources`
drop policy if exists "Users can view own saved resources" on public.saved_resources;
create policy "Users can view own saved resources"
  on public.saved_resources for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own saved resources" on public.saved_resources;
create policy "Users can insert own saved resources"
  on public.saved_resources for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own saved resources" on public.saved_resources;
create policy "Users can delete own saved resources"
  on public.saved_resources for delete
  to authenticated
  using (auth.uid() = user_id);

-- Policies for `public.custom_opportunities`
drop policy if exists "Users can view own custom opportunities" on public.custom_opportunities;
create policy "Users can view own custom opportunities"
  on public.custom_opportunities for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own custom opportunities" on public.custom_opportunities;
create policy "Users can insert own custom opportunities"
  on public.custom_opportunities for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own custom opportunities" on public.custom_opportunities;
create policy "Users can update own custom opportunities"
  on public.custom_opportunities for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own custom opportunities" on public.custom_opportunities;
create policy "Users can delete own custom opportunities"
  on public.custom_opportunities for delete
  to authenticated
  using (auth.uid() = user_id);

-- 6. Ensure `public.opportunities` remains publicly readable (without modifying its rows or columns)
do $$
begin
  if exists (
    select 1
    from pg_tables
    where schemaname = 'public' and tablename = 'opportunities'
  ) then
    if not exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'opportunities'
        and cmd = 'SELECT'
    ) then
      create policy "Public can read opportunities"
        on public.opportunities for select
        to anon, authenticated
        using (true);
    end if;
  end if;
end $$;
