-- wheet · Options to vote on, for events too
--
-- Free time could already carry a few ideas of what to do, and friends could
-- tap the ones they're up for. Now a "Join me" event can carry them too (as
-- options for friends to vote on), so a vote is allowed on an idea that is on
-- a block of either kind.
--
-- Safe to run more than once.

create or replace function private.block_has_idea(_block_id uuid, _idea_id text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.blocks b
    where b.id = _block_id
      and b.type in ('free', 'join')
      and exists (select 1 from jsonb_array_elements(b.ideas) i where i ->> 'id' = _idea_id)
  );
$$;

revoke execute on function private.block_has_idea(uuid, text) from public, anon;
grant execute on function private.block_has_idea(uuid, text) to authenticated, service_role;
