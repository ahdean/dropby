-- =============================================================================
-- wheet · 13 · Adventures
-- =============================================================================
-- A game two friends play together, each whenever they're free: each picks a
-- hero, and everything that happens (levels, skills, the story's dilemmas, the
-- arena, the village they build) belongs to that pair. The rules live in the
-- app (src/lib/adventure); the database keeps each adventure's shared state,
-- a log of what happened, and who may see and change it.
--
-- Only adds things.
-- =============================================================================

create table public.adventures (
  id          uuid primary key default gen_random_uuid(),
  -- Who started it, and the friend they invited.
  created_by  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  partner_id  uuid not null references public.profiles (id) on delete cascade,
  -- invited: waiting for the friend to say yes; active: under way; ended: over (kept to look back on).
  status      text not null default 'invited' check (status in ('invited', 'active', 'ended')),
  -- Everything about the game (heroes, levels, story, village), as the app writes it.
  state       jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object' and octet_length(state::text) < 200000),
  -- Goes up by one with every change, so two saves at once can't overwrite each other.
  version     integer not null default 0 check (version >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint adventures_two_people check (created_by <> partner_id)
);
create index adventures_created_by_idx on public.adventures (created_by);
create index adventures_partner_idx on public.adventures (partner_id);

create trigger adventures_touch before update on public.adventures
  for each row execute function private.touch_updated_at();

-- Is this person one of the adventure's two players?
create function private.plays_in(_adventure_id uuid, _user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.adventures a
    where a.id = _adventure_id and _user in (a.created_by, a.partner_id)
  );
$$;

revoke execute on function private.plays_in(uuid, uuid) from public, anon;
grant execute on function private.plays_in(uuid, uuid) to authenticated, service_role;

-- Checks on every change: the players never change; only the invited friend
-- says yes (invited → active); an ended adventure stays ended; and each save
-- moves the version on by exactly one.
create function private.on_adventure_changing()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.created_by <> old.created_by or new.partner_id <> old.partner_id then
    raise exception 'The players of an adventure cannot change.' using errcode = 'P0001';
  end if;
  if old.status = 'invited' and new.status = 'active' and (select auth.uid()) is distinct from old.partner_id then
    raise exception 'Only the invited friend can start the adventure.' using errcode = 'P0001';
  end if;
  if old.status = 'ended' and new.status <> 'ended' then
    raise exception 'This adventure is over.' using errcode = 'P0001';
  end if;
  if new.status = 'invited' and old.status <> 'invited' then
    raise exception 'An adventure under way cannot go back to an invitation.' using errcode = 'P0001';
  end if;
  if new.state is distinct from old.state and new.version <> old.version + 1 then
    raise exception 'Someone else saved first: reload and try again.' using errcode = '40001';
  end if;
  return new;
end;
$$;

create trigger adventures_before_update before update on public.adventures
  for each row execute function private.on_adventure_changing();

revoke execute on function private.on_adventure_changing() from public, anon;

alter table public.adventures enable row level security;

revoke all on public.adventures from anon, authenticated;
grant select, insert, delete              on public.adventures to authenticated;
grant update (status, state, version)     on public.adventures to authenticated;
grant all                                 on public.adventures to service_role;

create policy "adventures: players read"
  on public.adventures for select to authenticated
  using ((select auth.uid()) in (created_by, partner_id));

-- Start one with a connection (not someone blocked), as an invitation.
create policy "adventures: start with a connection"
  on public.adventures for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'invited'
    and version = 0
    and private.are_connected(created_by, partner_id)
    and not private.is_blocked_pair(created_by, partner_id)
  );

create policy "adventures: players play"
  on public.adventures for update to authenticated
  using ((select auth.uid()) in (created_by, partner_id))
  with check ((select auth.uid()) in (created_by, partner_id));

-- Either player can delete it (declining an invitation, or leaving for good).
create policy "adventures: players delete"
  on public.adventures for delete to authenticated
  using ((select auth.uid()) in (created_by, partner_id));

-- ---------------------------------------------------------------------------
-- What happened, for both players to look back on
-- ---------------------------------------------------------------------------
create table public.adventure_log (
  id            uuid primary key default gen_random_uuid(),
  adventure_id  uuid not null references public.adventures (id) on delete cascade,
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- story, arena, training, town, hero, ...
  kind          text not null check (char_length(kind) between 1 and 30),
  -- One line for people to read: "Mika's Fox Tinkerer caught 9 critters in the arena."
  summary       text not null check (char_length(btrim(summary)) between 1 and 300),
  created_at    timestamptz not null default now()
);
create index adventure_log_adventure_idx on public.adventure_log (adventure_id, created_at desc);

alter table public.adventure_log enable row level security;

revoke all on public.adventure_log from anon, authenticated;
grant select, insert on public.adventure_log to authenticated;
grant all            on public.adventure_log to service_role;

create policy "adventure_log: players read"
  on public.adventure_log for select to authenticated
  using (private.plays_in(adventure_id, (select auth.uid())));

create policy "adventure_log: players write"
  on public.adventure_log for insert to authenticated
  with check (user_id = (select auth.uid()) and private.plays_in(adventure_id, (select auth.uid())));

-- ---------------------------------------------------------------------------
-- The bell: an invitation, and news from the other player
-- ---------------------------------------------------------------------------
alter table public.notifications add column adventure_id uuid references public.adventures (id) on delete cascade;

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'event_shared', 'free_shared', 'rsvp', 'chat', 'connected', 'group_added', 'invite_accepted',
  'dm', 'block_dm', 'idea_vote',
  'adventure'  -- an adventure invitation, or the other player did something (coalesced per adventure)
));

create unique index notifications_adventure_uniq
  on public.notifications (user_id, adventure_id) where type = 'adventure' and read_at is null;

-- An invitation: tell the friend.
create function private.on_adventure_inserted()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, actor_id, adventure_id, data)
  values (new.partner_id, 'adventure', new.created_by, new.id, jsonb_build_object(
    'actor_name', (select p.name from public.profiles p where p.id = new.created_by),
    'preview', 'wants to start an adventure with you'))
  on conflict (user_id, adventure_id) where type = 'adventure' and read_at is null
  do update set actor_id = excluded.actor_id, data = excluded.data, created_at = now();
  return new;
end;
$$;

create trigger adventures_after_insert after insert on public.adventures
  for each row execute function private.on_adventure_inserted();

-- Something happened: tell the other player (one unread note per adventure, the latest line).
create function private.on_adventure_logged()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  _other uuid;
begin
  select case when a.created_by = new.user_id then a.partner_id else a.created_by end into _other
  from public.adventures a where a.id = new.adventure_id;
  if _other is null then
    return new;
  end if;
  insert into public.notifications (user_id, type, actor_id, adventure_id, data)
  values (_other, 'adventure', new.user_id, new.adventure_id, jsonb_build_object(
    'actor_name', (select p.name from public.profiles p where p.id = new.user_id),
    'preview', left(new.summary, 120)))
  on conflict (user_id, adventure_id) where type = 'adventure' and read_at is null
  do update set actor_id = excluded.actor_id, data = excluded.data, created_at = now();
  return new;
end;
$$;

create trigger adventure_log_after_insert after insert on public.adventure_log
  for each row execute function private.on_adventure_logged();

revoke execute on function private.on_adventure_inserted() from public, anon;
revoke execute on function private.on_adventure_logged() from public, anon;

-- Live updates (Realtime applies the read rules above to every subscriber).
alter publication supabase_realtime add table public.adventures;
alter publication supabase_realtime add table public.adventure_log;
