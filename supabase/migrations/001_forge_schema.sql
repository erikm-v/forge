-- Forge progress schema
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  xp integer not null default 0,
  streak_count integer not null default 0,
  last_active_date date,
  patches text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.module_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  module_id text not null,
  unit_id text not null,
  status text not null check (status in ('locked', 'available', 'completed')),
  score integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, module_id, unit_id)
);

alter table public.profiles enable row level security;
alter table public.module_progress enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "progress_select_own" on public.module_progress;
drop policy if exists "progress_insert_own" on public.module_progress;
drop policy if exists "progress_update_own" on public.module_progress;
drop policy if exists "progress_upsert_own" on public.module_progress;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

create policy "progress_select_own"
  on public.module_progress for select
  using (auth.uid() = user_id);

create policy "progress_insert_own"
  on public.module_progress for insert
  with check (auth.uid() = user_id);

create policy "progress_update_own"
  on public.module_progress for update
  using (auth.uid() = user_id);
