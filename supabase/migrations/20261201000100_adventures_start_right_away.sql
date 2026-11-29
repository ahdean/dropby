-- =============================================================================
-- wheet · 14 · Adventures start right away
-- =============================================================================
-- Starting an adventure with a friend no longer waits for them to say yes:
-- it's under way at once, and the friend is told ("started an adventure with
-- you"). Either of them can still leave it (which deletes it for both).
-- Any invitations still waiting become adventures under way.
--
-- Run after 20261130000100_adventures.sql.
-- =============================================================================

alter table public.adventures alter column status set default 'active';

-- The same checks as before, without "only the invited friend says yes".
create or replace function private.on_adventure_changing()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.created_by <> old.created_by or new.partner_id <> old.partner_id then
    raise exception 'The players of an adventure cannot change.' using errcode = 'P0001';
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

-- Start one with a connection (not someone blocked), under way at once.
drop policy "adventures: start with a connection" on public.adventures;
create policy "adventures: start with a connection"
  on public.adventures for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status in ('active', 'invited')
    and version = 0
    and private.are_connected(created_by, partner_id)
    and not private.is_blocked_pair(created_by, partner_id)
  );

-- The friend hears about it.
create or replace function private.on_adventure_inserted()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, actor_id, adventure_id, data)
  values (new.partner_id, 'adventure', new.created_by, new.id, jsonb_build_object(
    'actor_name', (select p.name from public.profiles p where p.id = new.created_by),
    'preview', 'started an adventure with you'))
  on conflict (user_id, adventure_id) where type = 'adventure' and read_at is null
  do update set actor_id = excluded.actor_id, data = excluded.data, created_at = now();
  return new;
end;
$$;

-- Invitations still waiting: under way now.
update public.adventures set status = 'active' where status = 'invited';
