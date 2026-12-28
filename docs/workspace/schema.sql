-- Run once in the Supabase Free project SQL editor, never in the public site.
create table if not exists public.workspace_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and data->>'schema' = '1'),
  revision bigint not null default 0 check (revision >= 0)
);
alter table public.workspace_state enable row level security;
revoke all on public.workspace_state from anon;
grant select, insert, update on public.workspace_state to authenticated;
drop policy if exists workspace_select on public.workspace_state;
drop policy if exists workspace_insert on public.workspace_state;
drop policy if exists workspace_update on public.workspace_state;
create policy workspace_select on public.workspace_state for select to authenticated using ((select auth.uid()) = user_id);
create policy workspace_insert on public.workspace_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy workspace_update on public.workspace_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
