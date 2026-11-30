-- =============================================================================
-- wheet · 16 · The owl's and the alpaca's questions (personality)
-- =============================================================================
-- In adventures, an owl and an alpaca pop up now and then with a question:
-- the owl's philosophy questions place you on the alignment chart, the
-- alpaca's give a four-letter type and an Enneagram type. The answers belong
-- to the person, not to an adventure, so the results are the same in every
-- adventure. One row per person.
--
-- Private unless the person shares them: then the friends they're on an
-- adventure with can see them too (and nobody else).
--
-- Only adds things.
-- =============================================================================

create table public.personalities (
  user_id     uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  -- { "owl": { questionId: answer }, "type": {…}, "ennea": {…} }, as the app writes it.
  answers     jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object' and octet_length(answers::text) < 20000),
  -- Let the friends you're on adventures with see your results.
  shared      boolean not null default false,
  updated_at  timestamptz not null default now()
);

alter table public.personalities enable row level security;
revoke all on public.personalities from anon, authenticated;
grant select, insert, update, delete on public.personalities to authenticated;
grant all on public.personalities to service_role;

-- Your own: read and write.
create policy personalities_own on public.personalities
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Someone else's: read only if they share it and you're on an adventure together.
create policy personalities_shared_with_adventure_friends on public.personalities
  for select to authenticated
  using (
    shared
    and exists (
      select 1 from public.adventures a
      where (a.created_by = (select auth.uid()) and a.partner_id = personalities.user_id)
         or (a.partner_id = (select auth.uid()) and a.created_by = personalities.user_id)
    )
  );
