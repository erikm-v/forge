-- Forge hardening: run AFTER 001_forge_schema.sql (safe to re-run).

alter table public.profiles add column if not exists best_streak integer not null default 0;
alter table public.profiles add column if not exists state jsonb not null default '{}'::jsonb;

-- Sanity limits so a tampered client cannot store junk or huge payloads.
alter table public.profiles drop constraint if exists profiles_limits;
alter table public.profiles add constraint profiles_limits check (
  xp between 0 and 200000
  and streak_count between 0 and 3700
  and best_streak between 0 and 3700
  and cardinality(patches) <= 30
  and (display_name is null or char_length(display_name) <= 40)
  and octet_length(state::text) <= 60000
);

alter table public.module_progress drop constraint if exists module_progress_limits;
alter table public.module_progress add constraint module_progress_limits check (
  module_id ~ '^[a-z0-9-]{1,40}$'
  and unit_id ~ '^[a-z0-9-]{1,40}$'
  and score between 0 and 100000
);

-- Only signed-in users touch data; nothing is open to the anon role.
revoke all on public.profiles from anon;
revoke all on public.module_progress from anon;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.module_progress to authenticated;

-- Recreate every policy with WITH CHECK so a row can never be re-pointed at another user.
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('profiles', 'module_progress')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

create policy "profiles_select_own" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated
  using ((select auth.uid()) = id);

create policy "progress_select_own" on public.module_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "progress_insert_own" on public.module_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "progress_update_own" on public.module_progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "progress_delete_own" on public.module_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

-- In-app "Delete my account" (required by Apple/Google when an app has accounts).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
