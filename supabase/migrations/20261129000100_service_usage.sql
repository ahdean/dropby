-- =============================================================================
-- wheet · 12 · A monthly cap on paid searches
-- =============================================================================
-- Google charges for place searches beyond a free allowance each month. wheet
-- counts its searches here and stops at a limit set by the app (900 a month by
-- default, inside Google's 1,000 free), so there can be no surprise bill
-- whatever happens in Google's own settings.
--
-- Only adds things.
-- =============================================================================

create table public.service_usage (
  -- The first day of the month (UTC) the count is for.
  month    date not null,
  service  text not null check (service in ('google_places')),
  uses     integer not null default 0 check (uses >= 0),
  primary key (month, service)
);

alter table public.service_usage enable row level security;

revoke all on public.service_usage from anon, authenticated;
grant select on public.service_usage to authenticated;
grant all on public.service_usage to service_role;

-- Anyone signed in may see how much of this month's allowance is used.
create policy "service_usage: signed-in reads"
  on public.service_usage for select to authenticated
  using (true);

-- Count one use of a service this month, unless the limit is reached.
-- True: go ahead (it has been counted). False: the limit is reached.
create function public.use_service(_service text, _limit integer)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  _uses integer;
begin
  if (select auth.uid()) is null or _limit is null or _limit < 1 then
    return false;
  end if;
  insert into public.service_usage as u (month, service, uses)
  values (date_trunc('month', now() at time zone 'utc')::date, _service, 1)
  on conflict (month, service) do update set uses = u.uses + 1
    where u.uses < _limit
  returning u.uses into _uses;
  return _uses is not null;
end;
$$;

revoke execute on function public.use_service(text, integer) from public, anon;
grant execute on function public.use_service(text, integer) to authenticated, service_role;
