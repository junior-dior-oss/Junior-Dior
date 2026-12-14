-- JUNIOR X DEV — Supabase SQL schema
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Developer',
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  category text not null check (category in ('WhatsApp Bots','Scripts & Code','API & Developer Tools','Autre')),
  description text not null check (char_length(description) between 10 and 800),
  project_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create index if not exists projects_status_created_idx on public.projects(status, created_at desc);
create index if not exists projects_owner_idx on public.projects(owner_id);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;

-- Create a profile for each new auth account. Users cannot choose their own role.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, display_name, role)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'Developer'), 'user');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

drop policy if exists "Profiles readable by owner" on public.profiles;
create policy "Profiles readable by owner" on public.profiles
for select to authenticated using (id = (select auth.uid()) or public.is_admin());

drop policy if exists "Owner can update own display name" on public.profiles;
create policy "Owner can update own display name" on public.profiles
for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()) and role = (select role from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "Approved projects public" on public.projects;
create policy "Approved projects public" on public.projects
for select to anon, authenticated using (status = 'approved');

drop policy if exists "Owners can read own projects" on public.projects;
create policy "Owners can read own projects" on public.projects
for select to authenticated using (owner_id = (select auth.uid()) or public.is_admin());

drop policy if exists "Authenticated users submit projects" on public.projects;
create policy "Authenticated users submit projects" on public.projects
for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Owners can delete own pending projects" on public.projects;
create policy "Owners can delete own pending projects" on public.projects
for delete to authenticated using (owner_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Admins moderate projects" on public.projects;
create policy "Admins moderate projects" on public.projects
for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- IMPORTANT: after creating your first account, promote its UUID manually:
-- update public.profiles set role = 'admin' where id = 'YOUR-AUTH-USER-UUID';
