-- =============================================================================
-- wheet · 15 · Finding people by phone number, and connection requests
-- =============================================================================
-- Find people who are already on wheet by their phone number: typed in, or
-- from your contacts. Only exact numbers are looked up (nothing like a
-- search by name or part of a number), only people who allow it are found
-- (profiles.findable, on unless switched off), and each person can look up
-- at most 3,000 numbers a day. Numbers are compared and then forgotten:
-- nothing about a lookup is stored except how many numbers it had.
--
-- Finding someone doesn't connect you: it sends a request, and you're
-- connected once they accept. A declined request quietly stays declined (the
-- sender isn't told, and asking again doesn't notify them again).
--
-- Only adds things.
-- =============================================================================

-- Can people who have my number find me? (Profile page.)
alter table public.profiles add column findable boolean not null default true;
grant update (findable) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Requests. Read and written only through the functions below (which also
-- give the names: neither side can see the other's profile until connected).
-- ---------------------------------------------------------------------------
create table public.connection_requests (
  from_id      uuid not null references public.profiles (id) on delete cascade,
  to_id        uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  -- Set when the other person says no. The sender still sees it as waiting.
  declined_at  timestamptz,
  primary key (from_id, to_id),
  constraint connection_requests_not_self check (from_id <> to_id)
);
create index connection_requests_to_idx on public.connection_requests (to_id);

alter table public.connection_requests enable row level security;
revoke all on public.connection_requests from anon, authenticated;
grant all on public.connection_requests to service_role;

-- Once two people are connected (however it happened), requests between them are done.
create function private.on_connected_clear_requests()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.connection_requests
  where (from_id = new.user_a and to_id = new.user_b) or (from_id = new.user_b and to_id = new.user_a);
  return new;
end;
$$;

create trigger connections_clear_requests after insert on public.connections
  for each row execute function private.on_connected_clear_requests();

revoke execute on function private.on_connected_clear_requests() from public, anon;

-- How many numbers each person has looked up, per day (the only trace of a lookup).
create table private.phone_lookups (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  day      date not null default current_date,
  numbers  integer not null default 0,
  primary key (user_id, day)
);
revoke all on private.phone_lookups from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The bell: "Mika wants to connect"
-- ---------------------------------------------------------------------------
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'event_shared', 'free_shared', 'rsvp', 'chat', 'connected', 'group_added', 'invite_accepted',
  'dm', 'block_dm', 'idea_vote', 'adventure',
  'connection_request'  -- someone would like to connect with you
));

create unique index notifications_connection_request_uniq
  on public.notifications (user_id, actor_id) where type = 'connection_request' and read_at is null;

-- ---------------------------------------------------------------------------
-- find_people_by_phone: which of these numbers belong to people on wheet who
-- can be found. US numbers in any format; up to 500 at a time. Each match
-- comes back with the number as stored ("12025550123"), the person's name and
-- picture, and where things stand: connected, requested (by me), incoming
-- (they asked me) or none.
-- ---------------------------------------------------------------------------
create function public.find_people_by_phone(_phones text[])
returns table (phone text, id uuid, name text, avatar_url text, status text)
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  wanted text[];
  used integer;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  -- Digits only, with the country code: "(202) 555-0123" → "12025550123".
  select coalesce(array_agg(distinct n), '{}') into wanted
  from (
    select case when length(d) = 10 then '1' || d else d end as n
    from (select regexp_replace(coalesce(raw, ''), '\D', '', 'g') as d from unnest(coalesce(_phones, '{}')) as raw) digits
  ) normalized
  where n ~ '^1[2-9][0-9]{2}[2-9][0-9]{6}$';
  if cardinality(wanted) = 0 then
    return;
  end if;
  if cardinality(wanted) > 500 then
    raise exception 'Look up at most 500 numbers at a time.' using errcode = '22023';
  end if;

  insert into private.phone_lookups (user_id, day, numbers) values (me, current_date, cardinality(wanted))
  on conflict (user_id, day) do update set numbers = private.phone_lookups.numbers + excluded.numbers
  returning private.phone_lookups.numbers into used;
  if used > 3000 then
    raise exception 'That''s a lot of numbers for one day. Try again tomorrow.' using errcode = '54000';
  end if;

  return query
    select u.phone::text, p.id, p.name, p.avatar_url,
      case
        when private.are_connected(me, p.id) then 'connected'
        when exists (select 1 from public.connection_requests r where r.from_id = me and r.to_id = p.id) then 'requested'
        when exists (select 1 from public.connection_requests r where r.from_id = p.id and r.to_id = me and r.declined_at is null) then 'incoming'
        else 'none'
      end
    from auth.users u
    join public.profiles p on p.id = u.id
    where u.phone = any (wanted)
      and p.id <> me
      and p.findable
      and not private.is_blocked_pair(me, p.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- request_connection: ask to connect. If they had already asked you, you're
-- connected straight away. Returns 'requested' or 'connected'.
-- ---------------------------------------------------------------------------
create function public.request_connection(target uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  my_name text;
  pending integer;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if target is null or target = me then
    raise exception 'You cannot connect with yourself' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = target) then
    raise exception 'No one with that account' using errcode = '22023';
  end if;
  if private.are_connected(me, target) then
    return 'connected';
  end if;
  -- A block between you: say "requested" and do nothing, so the block isn't revealed.
  if private.is_blocked_pair(me, target) then
    return 'requested';
  end if;
  select p.name into my_name from public.profiles p where p.id = me;

  -- They asked first: that's a yes from both of you.
  if exists (select 1 from public.connection_requests where from_id = target and to_id = me) then
    perform private.connect(me, target);
    update public.notifications set read_at = now()
    where user_id = me and actor_id = target and type = 'connection_request' and read_at is null;
    insert into public.notifications (user_id, type, actor_id, data)
    values (target, 'connected', me, jsonb_build_object('actor_name', my_name))
    on conflict (user_id, actor_id) where type = 'connected' and read_at is null
    do update set created_at = now();
    return 'connected';
  end if;

  -- Asked before (and maybe declined): nothing new to tell them.
  if exists (select 1 from public.connection_requests where from_id = me and to_id = target) then
    return 'requested';
  end if;
  select count(*) into pending from public.connection_requests where from_id = me;
  if pending >= 50 then
    raise exception 'You have 50 requests waiting. Cancel some before asking more people.' using errcode = '54000';
  end if;
  insert into public.connection_requests (from_id, to_id) values (me, target);
  insert into public.notifications (user_id, type, actor_id, data)
  values (target, 'connection_request', me, jsonb_build_object('actor_name', my_name))
  on conflict (user_id, actor_id) where type = 'connection_request' and read_at is null
  do update set created_at = now();
  return 'requested';
end;
$$;

-- ---------------------------------------------------------------------------
-- answer_connection_request: yes (connected) or no (declined, quietly).
-- Returns true when you're now connected.
-- ---------------------------------------------------------------------------
create function public.answer_connection_request(_from uuid, _accept boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from public.connection_requests where from_id = _from and to_id = me and declined_at is null) then
    return private.are_connected(me, _from);
  end if;
  update public.notifications set read_at = now()
  where user_id = me and actor_id = _from and type = 'connection_request' and read_at is null;
  if not coalesce(_accept, false) then
    update public.connection_requests set declined_at = now() where from_id = _from and to_id = me;
    return false;
  end if;
  perform private.connect(me, _from);
  insert into public.notifications (user_id, type, actor_id, data)
  values (_from, 'connected', me, jsonb_build_object('actor_name', (select p.name from public.profiles p where p.id = me)))
  on conflict (user_id, actor_id) where type = 'connected' and read_at is null
  do update set created_at = now();
  return private.are_connected(me, _from);
end;
$$;

-- cancel_connection_request: take back a request you sent.
create function public.cancel_connection_request(_to uuid)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.connection_requests where from_id = auth.uid() and to_id = _to;
$$;

-- ---------------------------------------------------------------------------
-- get_connection_requests: requests to me (waiting for my answer) and from me
-- (waiting for theirs; a declined one still shows as waiting), with names.
-- ---------------------------------------------------------------------------
create function public.get_connection_requests()
returns table (id uuid, name text, avatar_url text, direction text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.name, p.avatar_url, 'incoming'::text, r.created_at
  from public.connection_requests r
  join public.profiles p on p.id = r.from_id
  where r.to_id = auth.uid() and r.declined_at is null and not private.is_blocked_pair(r.from_id, r.to_id)
  union all
  select p.id, p.name, p.avatar_url, 'outgoing'::text, r.created_at
  from public.connection_requests r
  join public.profiles p on p.id = r.to_id
  where r.from_id = auth.uid()
    and not exists (select 1 from public.user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = r.to_id)
  order by 5 desc;
$$;

revoke execute on function public.find_people_by_phone(text[]) from public, anon;
revoke execute on function public.request_connection(uuid) from public, anon;
revoke execute on function public.answer_connection_request(uuid, boolean) from public, anon;
revoke execute on function public.cancel_connection_request(uuid) from public, anon;
revoke execute on function public.get_connection_requests() from public, anon;
grant execute on function public.find_people_by_phone(text[]) to authenticated;
grant execute on function public.request_connection(uuid) to authenticated;
grant execute on function public.answer_connection_request(uuid, boolean) to authenticated;
grant execute on function public.cancel_connection_request(uuid) to authenticated;
grant execute on function public.get_connection_requests() to authenticated;
