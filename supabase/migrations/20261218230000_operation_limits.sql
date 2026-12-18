-- Server only. A single statement serializes concurrent reservations per UTC day.
create table public.seofonic_operation_usage (
  scope text not null,
  operation text not null,
  day date not null,
  used integer not null check (used > 0),
  primary key (scope, operation, day)
);
alter table public.seofonic_operation_usage enable row level security;
create policy server_usage on public.seofonic_operation_usage
  for all to service_role using (true) with check (true);
revoke all on public.seofonic_operation_usage from public, anon, authenticated;
grant select, insert, update, delete on public.seofonic_operation_usage to service_role;

create function public.seofonic_reserve(p_scope text, p_operation text, p_limit integer, p_global integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  bucket text;
  cap integer;
begin
  if p_scope is null or p_scope = '*' or coalesce(p_limit,0)<1 or coalesce(p_global,0)<1 then return false; end if;
  -- The exception block rolls both reservations back if either limit is full.
  foreach bucket in array array[p_scope, '*'] loop
    cap := case when bucket='*' then p_global else p_limit end;
    insert into public.seofonic_operation_usage as u(scope, operation, day, used)
    values (bucket,p_operation,today,1)
    on conflict(scope,operation,day) do update set used=u.used+1 where u.used<cap;
    if not found then raise exception using errcode='P4001'; end if;
  end loop;
  return true;
exception when sqlstate 'P4001' then return false;
end $$;
revoke all on function public.seofonic_reserve(text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.seofonic_reserve(text,text,integer,integer) to service_role;
