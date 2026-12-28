-- Dedicated single-owner workspace. Only the Edge Function service role can access these tables.
create table if not exists public.workspace_otp_state (
  id integer primary key check(id = 1),
  data jsonb,
  revision bigint not null default 0 check(revision >= 0),
  check (data is null or (jsonb_typeof(data) = 'object' and data->>'schema' = '1'))
);
insert into public.workspace_otp_state(id) values(1) on conflict do nothing;
create table if not exists public.workspace_otp_guard (
  id integer primary key check(id = 1),
  attempts integer not null default 0,
  total_attempts integer not null default 0,
  window_start timestamptz not null default now(),
  last_counter bigint not null default -1
);
alter table public.workspace_otp_guard add column if not exists total_attempts integer not null default 0;
insert into public.workspace_otp_guard(id) values(1) on conflict do nothing;
create table if not exists public.workspace_otp_sessions (
  token_hash text primary key,
  expires_at timestamptz not null
);
alter table public.workspace_otp_state enable row level security;
alter table public.workspace_otp_guard enable row level security;
alter table public.workspace_otp_sessions enable row level security;
revoke all on public.workspace_otp_state,public.workspace_otp_guard,public.workspace_otp_sessions from public, anon, authenticated;
grant select,insert,update,delete on public.workspace_otp_state,public.workspace_otp_guard,public.workspace_otp_sessions to service_role;

-- Atomic global attempt limit across isolates. All verification attempts count.
create or replace function public.workspace_otp_take_attempt()
returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer; total integer; started timestamptz;
begin
  select attempts,total_attempts,window_start into n,total,started from public.workspace_otp_guard where id=1 for update;
  if total >= 10 then return false; end if;
  if started <= now() - interval '5 minutes' then
    update public.workspace_otp_guard set attempts=1,total_attempts=total_attempts+1,window_start=now() where id=1;
    return true;
  end if;
  if n >= 5 then return false; end if;
  update public.workspace_otp_guard set attempts=attempts+1,total_attempts=total_attempts+1 where id=1;
  return true;
end $$;
-- Prevent replay, including concurrent attempts.
create or replace function public.workspace_otp_consume(p_counter bigint)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  update public.workspace_otp_guard set last_counter=p_counter,attempts=0,total_attempts=0,window_start=now() where id=1 and last_counter < p_counter;
  return found;
end $$;
revoke execute on function public.workspace_otp_take_attempt() from public,anon,authenticated;
revoke execute on function public.workspace_otp_consume(bigint) from public,anon,authenticated;
grant execute on function public.workspace_otp_take_attempt() to service_role;
grant execute on function public.workspace_otp_consume(bigint) to service_role;
