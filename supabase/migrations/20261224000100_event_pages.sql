-- =============================================================================
-- wheet · Event pages: a look of their own, more pictures, and who can see them
-- =============================================================================
-- Only adds things: older versions of the app keep working with it. Run it
-- after 20261126000100_pictures_and_hidden_places.sql.
--
-- 1. blocks.style: how an event's page looks (its background, an emoji
--    floating over it, the title's font and colour). A small object; the app
--    ignores anything in it that it doesn't know.
-- 2. blocks.gallery_paths: up to 8 more pictures, each a file in the host's
--    own folder (like the cover) or one of the app's own pictures by name.
-- 3. blocks.visibility: 'people' (as before: the connections and groups it is
--    shared with), 'link' (private: only people the link is sent to, who are
--    added when they open it, as before) or 'open' (open to anyone: its
--    connections see it, and the link's public preview shows the place too).
-- 4. Covers can be one of the app's animated pictures by name
--    ("preset:confetti-fall"), and uploaded pictures can be GIFs.
-- 5. The invite link's public preview carries the look and the pictures, and
--    for an open event also the place and how many are in (never who).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1–3. New columns
-- ---------------------------------------------------------------------------
alter table public.blocks
  add column if not exists style jsonb
    constraint blocks_style_small check (style is null or (jsonb_typeof(style) = 'object' and pg_column_size(style) <= 2000)),
  add column if not exists gallery_paths text[] not null default '{}',
  add column if not exists visibility text not null default 'people'
    constraint blocks_visibility_known check (visibility in ('people', 'link', 'open'));

-- Each extra picture: a file in the host's own folder, or an app picture by name.
-- (Written out in full rather than as a function, so it needs no extra rights.)
alter table public.blocks drop constraint if exists blocks_gallery_own_folder;
alter table public.blocks add constraint blocks_gallery_own_folder check (
  cardinality(gallery_paths) <= 8
  and array_position(gallery_paths, null) is null
  and (
    cardinality(gallery_paths) = 0
    or array_to_string(gallery_paths, '|') ~ (
      '^(' || owner_id::text || '/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)|preset:[a-z0-9-]{1,40})'
      || '(\|(' || owner_id::text || '/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)|preset:[a-z0-9-]{1,40}))*$'
    )
  )
);

-- ---------------------------------------------------------------------------
-- 4. Covers: app pictures by name, and GIFs
-- ---------------------------------------------------------------------------
alter table public.blocks drop constraint if exists blocks_picture_path_own_folder;
alter table public.blocks add constraint blocks_picture_path_own_folder check (
  picture_path is null
  or (char_length(picture_path) <= 200
      and (picture_path ~ ('^' || owner_id::text || '/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)$')
           or picture_path ~ '^preset:[a-z0-9-]{1,40}$'))
);

grant update (style, gallery_paths, visibility) on public.blocks to authenticated;

update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'event-pictures';

-- ---------------------------------------------------------------------------
-- 5. The invite preview (same function, more fields)
-- ---------------------------------------------------------------------------
create or replace function public.get_invite_preview(_token text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'kind', case when i.block_id is null then 'connect' else 'block' end,
    'inviter', jsonb_build_object('name', p.name, 'avatar_url', p.avatar_url),
    'occurrence', i.occurrence,
    'block', case when b.id is null then null else jsonb_build_object(
      'type',          b.type,
      'title',         b.title,
      'emoji',         b.emoji,
      'description',   b.description,
      'has_location',  b.location is not null and btrim(b.location) <> '',
      'start_at',      b.start_at,
      'end_at',        b.end_at,
      'tz',            b.tz,
      'repeat_weekly', b.repeat_weekly,
      'picture_path',  b.picture_path,
      'style',         b.style,
      'gallery_paths', b.gallery_paths,
      'visibility',    b.visibility,
      -- Open to anyone: the place, and how many are in (not who).
      'location',      case when b.visibility = 'open' then b.location end,
      'going',         case when b.visibility = 'open' then (
                         select count(*) from public.rsvps r
                         where r.block_id = b.id and r.occurrence = i.occurrence and r.status = 'in'
                       ) end
    ) end
  )
  from public.invites i
  join public.profiles p on p.id = i.inviter_id
  left join public.blocks b on b.id = i.block_id
  where i.token = _token
    and i.revoked_at is null
    and i.expires_at > now()
    and (i.block_id is null or b.id is not null);
$$;

revoke execute on function public.get_invite_preview(text) from public;
grant execute on function public.get_invite_preview(text) to anon, authenticated, service_role;
