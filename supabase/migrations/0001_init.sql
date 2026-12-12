-- Personal site schema. Run this in the Supabase SQL editor (or `supabase db push`).
-- Everything is protected by row level security:
--   * anyone can read published rows and settings
--   * only users listed in `admins` who have completed TOTP (JWT aal = 'aal2') can write

create extension if not exists pgcrypto;

-- Who is allowed to edit content. Insert your auth user id here (see README).
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- True only for admins who signed in with password AND a verified authenticator code.
-- SECURITY INVOKER: the admins policy lets a user read only their own row, so this leaks nothing.
create or replace function public.is_admin_aal2()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
     and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

revoke all on function public.is_admin_aal2() from public;
grant execute on function public.is_admin_aal2() to anon, authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- content tables ----------

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9_]+(-[a-z0-9_]+)*$'),
  title text not null check (char_length(title) between 1 and 500),
  tagline text not null check (char_length(tagline) <= 500),
  description text not null check (char_length(description) <= 10000),
  highlights text[] not null default '{}',
  tech text[] not null default '{}',
  link_url text check (link_url is null or link_url ~* '^https?://'),
  repo_url text check (repo_url is null or repo_url ~* '^https?://'),
  image_url text check (image_url is null or image_url ~* '^https?://'),
  year text,
  featured boolean not null default false,
  published boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9_]+(-[a-z0-9_]+)*$'),
  organization text not null,
  role text not null,
  period text not null,
  location text,
  summary text not null check (char_length(summary) <= 10000),
  highlights text[] not null default '{}',
  kind text not null check (kind in ('work', 'research', 'education', 'activity', 'credential')),
  published boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9_]+(-[a-z0-9_]+)*$'),
  name text not null,
  items text[] not null default '{}',
  published boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Key/value settings rendered on the site (name, headline, email, links...). These are PUBLIC.
create table if not exists public.settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9_]+$'),
  value text not null default '' check (char_length(value) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects for each row execute function public.set_updated_at();
drop trigger if exists experiences_updated_at on public.experiences;
create trigger experiences_updated_at before update on public.experiences for each row execute function public.set_updated_at();
drop trigger if exists skill_groups_updated_at on public.skill_groups;
create trigger skill_groups_updated_at before update on public.skill_groups for each row execute function public.set_updated_at();
drop trigger if exists settings_updated_at on public.settings;
create trigger settings_updated_at before update on public.settings for each row execute function public.set_updated_at();

-- ---------- row level security ----------

alter table public.admins enable row level security;
alter table public.projects enable row level security;
alter table public.experiences enable row level security;
alter table public.skill_groups enable row level security;
alter table public.settings enable row level security;

-- admins: a user may only see their own row (used by the admin panel to confirm access)
drop policy if exists "admins read own row" on public.admins;
create policy "admins read own row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- projects
drop policy if exists "public reads published projects" on public.projects;
create policy "public reads published projects" on public.projects
  for select to anon, authenticated using (published = true or (select public.is_admin_aal2()));
drop policy if exists "admins write projects" on public.projects;
create policy "admins write projects" on public.projects
  for all to authenticated using ((select public.is_admin_aal2())) with check ((select public.is_admin_aal2()));

-- experiences
drop policy if exists "public reads published experiences" on public.experiences;
create policy "public reads published experiences" on public.experiences
  for select to anon, authenticated using (published = true or (select public.is_admin_aal2()));
drop policy if exists "admins write experiences" on public.experiences;
create policy "admins write experiences" on public.experiences
  for all to authenticated using ((select public.is_admin_aal2())) with check ((select public.is_admin_aal2()));

-- skill_groups
drop policy if exists "public reads published skill groups" on public.skill_groups;
create policy "public reads published skill groups" on public.skill_groups
  for select to anon, authenticated using (published = true or (select public.is_admin_aal2()));
drop policy if exists "admins write skill groups" on public.skill_groups;
create policy "admins write skill groups" on public.skill_groups
  for all to authenticated using ((select public.is_admin_aal2())) with check ((select public.is_admin_aal2()));

-- settings
drop policy if exists "public reads settings" on public.settings;
create policy "public reads settings" on public.settings
  for select to anon, authenticated using (true);
drop policy if exists "admins write settings" on public.settings;
create policy "admins write settings" on public.settings
  for all to authenticated using ((select public.is_admin_aal2())) with check ((select public.is_admin_aal2()));

-- Belt and braces: even with RLS, the anon role should never be able to write.
revoke insert, update, delete on all tables in schema public from anon;
