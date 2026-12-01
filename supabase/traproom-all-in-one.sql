-- TrapRoom database setup.
-- Paste this complete file into Supabase Dashboard SQL Editor and run it.
-- Do not add quotes, JSON wrappers, or markdown fences before or after this SQL.

begin;

-- SOURCE: 20261130000000_trap_room_backend.sql
-- TrapRoom backend schema
--
-- This migration is intentionally frontend-independent. It provides the data model,
-- RLS policies and server-side publication rules used by the future web/Capacitor app.
-- Apply it with `supabase db push` after linking the project.



create extension if not exists pgcrypto;

-- Enums are kept small and explicit so clients cannot invent states.
do $$
begin
  create type public.room_status as enum ('draft', 'published', 'archived');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.session_mode as enum ('play', 'owner_test');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.session_status as enum ('active', 'completed', 'failed', 'expired');
exception
  when duplicate_object then null;
end
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_username_format check (
    username = btrim(username)
    and username ~ '^[A-Za-z0-9_]{3,24}$'
  )
);

create unique index profiles_username_lower_key
  on public.profiles (lower(username));

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  code text not null default upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 8)),
  title text not null,
  description text not null default '',
  -- A draft is intentionally allowed to be structurally incomplete while it is being edited.
  -- Publication and owner testing validate it with validate_room_layout().
  draft jsonb not null,
  draft_version integer not null default 1,
  last_tested_draft_version integer,
  published_draft_version integer,
  status public.room_status not null default 'draft',
  published_revision_id uuid,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint rooms_code_format check (code ~ '^[A-Z0-9]{8}$'),
  constraint rooms_title_length check (char_length(btrim(title)) between 1 and 60),
  constraint rooms_description_length check (char_length(description) <= 280),
  constraint rooms_draft_object check (jsonb_typeof(draft) = 'object'),
  constraint rooms_draft_version_positive check (draft_version > 0),
  constraint rooms_tested_version_valid check (
    last_tested_draft_version is null
    or last_tested_draft_version between 1 and draft_version
  ),
  constraint rooms_published_version_valid check (
    published_draft_version is null or published_draft_version between 1 and draft_version
  )
);

create unique index rooms_code_key on public.rooms (code);
create index rooms_owner_id_idx on public.rooms (owner_id, updated_at desc);
create index rooms_published_idx on public.rooms (status, published_at desc);

create table public.room_revisions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  revision_number integer not null,
  layout jsonb not null,
  layout_checksum text not null,
  published_by uuid not null references auth.users (id) on delete cascade,
  published_at timestamptz not null default timezone('utc', now()),
  constraint room_revisions_layout_object check (jsonb_typeof(layout) = 'object'),
  constraint room_revisions_number_positive check (revision_number > 0),
  constraint room_revisions_room_version_key unique (room_id, revision_number)
);

alter table public.rooms
  add constraint rooms_published_revision_fk
  foreign key (published_revision_id)
  references public.room_revisions (id)
  on delete set null;

create index room_revisions_room_id_idx
  on public.room_revisions (room_id, revision_number desc);

create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  revision_id uuid references public.room_revisions (id) on delete set null,
  player_id uuid not null references auth.users (id) on delete cascade,
  mode public.session_mode not null,
  -- A private immutable snapshot makes a session independent of later room edits.
  layout_snapshot jsonb not null,
  draft_version integer,
  state jsonb not null default '{}'::jsonb,
  status public.session_status not null default 'active',
  result text,
  move_count integer not null default 0,
  started_at timestamptz not null default timezone('utc', now()),
  finished_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint game_sessions_layout_object check (jsonb_typeof(layout_snapshot) = 'object'),
  constraint game_sessions_move_count_nonnegative check (move_count >= 0),
  constraint game_sessions_test_version_rule check (
    (mode = 'owner_test' and draft_version is not null)
    or (mode = 'play' and draft_version is null)
  ),
  constraint game_sessions_finish_rule check (
    (status = 'active' and finished_at is null)
    or (status <> 'active' and finished_at is not null)
  )
);

create unique index one_active_game_session_per_player_room
  on public.game_sessions (room_id, player_id)
  where status = 'active';
create index game_sessions_room_id_idx on public.game_sessions (room_id, started_at desc);
create index game_sessions_player_id_idx on public.game_sessions (player_id, started_at desc);

create table public.room_completions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  revision_id uuid not null references public.room_revisions (id) on delete cascade,
  player_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null unique references public.game_sessions (id) on delete cascade,
  duration_ms integer not null,
  moves_count integer not null,
  score integer not null,
  completed_at timestamptz not null default timezone('utc', now()),
  constraint room_completions_duration_nonnegative check (duration_ms >= 0),
  constraint room_completions_moves_nonnegative check (moves_count >= 0),
  constraint room_completions_score_nonnegative check (score >= 0),
  -- A player receives at most one credited result for a room, even after new revisions.
  constraint one_credited_completion_per_room_player unique (room_id, player_id)
);

create index room_completions_room_score_idx
  on public.room_completions (room_id, score desc, duration_ms asc);
create index room_completions_player_idx
  on public.room_completions (player_id, completed_at desc);

create table public.room_likes (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (room_id, user_id)
);

create index room_likes_user_id_idx on public.room_likes (user_id);

-- Basic coordinate validation is shared by the publish RPC and can also be used in tests.
create or replace function public.traproom_validate_cell(
  p_cell jsonb,
  p_width integer,
  p_height integer
)
returns text
language plpgsql
immutable
as $$
declare
  v_x_text text;
  v_y_text text;
  v_x integer;
  v_y integer;
begin
  if p_cell is null or jsonb_typeof(p_cell) <> 'object' then
    return 'cell must be an object';
  end if;

  v_x_text := p_cell ->> 'x';
  v_y_text := p_cell ->> 'y';

  if v_x_text is null or v_x_text !~ '^-?[0-9]+$'
     or v_y_text is null or v_y_text !~ '^-?[0-9]+$' then
    return 'cell x and y must be integers';
  end if;

  begin
    v_x := v_x_text::integer;
    v_y := v_y_text::integer;
  exception when others then
    return 'cell coordinate is out of range';
  end;

  if v_x < 0 or v_x >= p_width or v_y < 0 or v_y >= p_height then
    return format('cell (%s,%s) is outside the room', v_x, v_y);
  end if;

  return null;
end;
$$;

create or replace function public.traproom_cell_key(p_cell jsonb)
returns text
language sql
immutable
strict
as $$
  select ($1 ->> 'x') || ':' || ($1 ->> 'y');
$$;

-- Returns NULL when valid, otherwise a human-readable reason. The layout is deliberately
-- small and grid-based so the future client and the server can replay exactly the same rules.
create or replace function public.validate_room_layout(p_layout jsonb)
returns text
language plpgsql
immutable
as $$
declare
  v_width integer;
  v_height integer;
  v_version integer;
  v_cell jsonb;
  v_label text;
  v_key text;
  v_type text;
  v_error text;
  v_seen text[] := array[]::text[];
begin
  if p_layout is null or jsonb_typeof(p_layout) <> 'object' then
    return 'layout must be a JSON object';
  end if;

  if p_layout ->> 'version' is null or (p_layout ->> 'version') !~ '^[0-9]+$' then
    return 'layout version is required';
  end if;
  begin
    v_version := (p_layout ->> 'version')::integer;
  exception when others then
    return 'layout version is invalid';
  end;
  if v_version <> 1 then
    return 'unsupported layout version';
  end if;

  if p_layout ->> 'width' is null or (p_layout ->> 'width') !~ '^[0-9]+$'
     or p_layout ->> 'height' is null or (p_layout ->> 'height') !~ '^[0-9]+$' then
    return 'width and height are required integers';
  end if;
  begin
    v_width := (p_layout ->> 'width')::integer;
    v_height := (p_layout ->> 'height')::integer;
  exception when others then
    return 'width or height is out of range';
  end;
  if v_width < 4 or v_width > 12 then
    return 'width must be between 4 and 12';
  end if;
  if v_height < 6 or v_height > 20 then
    return 'height must be between 6 and 20';
  end if;

  if jsonb_typeof(p_layout -> 'walls') <> 'array' then
    return 'walls must be an array';
  end if;
  if jsonb_array_length(p_layout -> 'walls') < 1 then
    return 'at least one wall is required';
  end if;
  if jsonb_array_length(p_layout -> 'walls') > (v_width * v_height - 5) then
    return 'too many walls';
  end if;

  if jsonb_typeof(p_layout -> 'traps') <> 'array' then
    return 'traps must be an array';
  end if;
  if jsonb_array_length(p_layout -> 'traps') < 2 then
    return 'at least two traps are required';
  end if;
  if jsonb_array_length(p_layout -> 'traps') > (v_width * v_height - 5) then
    return 'too many traps';
  end if;

  for v_label in
    select label
    from (values ('start'::text), ('key'::text), ('exit'::text)) as labels(label)
  loop
    v_error := public.traproom_validate_cell(p_layout -> v_label, v_width, v_height);
    if v_error is not null then
      return v_label || ': ' || v_error;
    end if;
    v_key := public.traproom_cell_key(p_layout -> v_label);
    if v_key = any(v_seen) then
      return 'start, key, exit, walls and traps cannot overlap';
    end if;
    v_seen := array_append(v_seen, v_key);
  end loop;

  for v_cell in select value from jsonb_array_elements(p_layout -> 'walls') as cells(value) loop
    v_error := public.traproom_validate_cell(v_cell, v_width, v_height);
    if v_error is not null then
      return 'wall: ' || v_error;
    end if;
    v_key := public.traproom_cell_key(v_cell);
    if v_key = any(v_seen) then
      return 'start, key, exit, walls and traps cannot overlap';
    end if;
    v_seen := array_append(v_seen, v_key);
  end loop;

  for v_cell in select value from jsonb_array_elements(p_layout -> 'traps') as cells(value) loop
    v_error := public.traproom_validate_cell(v_cell, v_width, v_height);
    if v_error is not null then
      return 'trap: ' || v_error;
    end if;
    v_type := lower(v_cell ->> 'type');
    if v_type is null or v_type not in ('spike', 'saw', 'fire') then
      return 'trap type must be spike, saw or fire';
    end if;
    v_key := public.traproom_cell_key(v_cell);
    if v_key = any(v_seen) then
      return 'start, key, exit, walls and traps cannot overlap';
    end if;
    v_seen := array_append(v_seen, v_key);
  end loop;

  return null;
end;
$$;

create or replace function public.touch_profile_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.id is distinct from old.id then
    raise exception 'profile id cannot change';
  end if;
  new.username := lower(btrim(new.username));
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

create trigger profiles_set_values
before insert or update on public.profiles
for each row execute function public.touch_profile_row();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
begin
  v_username := lower(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  if v_username !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'username must contain 3-24 letters, numbers or underscores';
  end if;

  insert into public.profiles (id, username)
  values (new.id, v_username);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.protect_and_touch_room()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_internal boolean := coalesce(current_setting('traproom.internal_write', true), 'off') = 'on';
begin
  if tg_op = 'UPDATE' then
    if not v_internal and (
      new.owner_id is distinct from old.owner_id
      or new.code is distinct from old.code
      or new.status is distinct from old.status
      or new.published_revision_id is distinct from old.published_revision_id
      or new.published_at is distinct from old.published_at
      or new.published_draft_version is distinct from old.published_draft_version
      or new.last_tested_draft_version is distinct from old.last_tested_draft_version
      or new.draft_version is distinct from old.draft_version
    ) then
      raise exception 'room lifecycle fields can only be changed by server functions';
    end if;

    if new.draft is distinct from old.draft then
      new.draft_version := old.draft_version + 1;
      new.last_tested_draft_version := null;
    end if;
  end if;

  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

create trigger rooms_protect_and_touch
before update on public.rooms
for each row execute function public.protect_and_touch_room();

-- The only client-callable publication path. It requires a successful owner test for
-- the exact current draft version and creates an immutable revision snapshot.
create or replace function public.publish_room(p_room_id uuid)
returns public.room_revisions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_revision public.room_revisions;
  v_error text;
  v_next_revision integer;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'authentication required';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found or v_room.owner_id is distinct from v_user_id then
    raise exception using errcode = '42501', message = 'only the room owner can publish it';
  end if;

  v_error := public.validate_room_layout(v_room.draft);
  if v_error is not null then
    raise exception using errcode = '22023', message = 'ROOM_INVALID: ' || v_error;
  end if;

  if v_room.last_tested_draft_version is distinct from v_room.draft_version then
    raise exception using errcode = '22023', message = 'ROOM_TEST_REQUIRED: test the current draft before publishing';
  end if;

  select coalesce(max(revision_number), 0) + 1
    into v_next_revision
  from public.room_revisions
  where room_id = v_room.id;

  perform set_config('traproom.internal_write', 'on', true);

  insert into public.room_revisions (
    room_id,
    revision_number,
    layout,
    layout_checksum,
    published_by
  )
  values (
    v_room.id,
    v_next_revision,
    v_room.draft,
    encode(digest(convert_to(v_room.draft::text, 'utf8'), 'sha256'), 'hex'),
    v_user_id
  )
  returning * into v_revision;

  update public.rooms
  set status = 'published',
      published_revision_id = v_revision.id,
      published_draft_version = draft_version,
      published_at = timezone('utc', now())
  where id = v_room.id;

  return v_revision;
end;
$$;

-- Edge Functions call this with the authenticated user's id after replaying a test
-- server-side. It is not executable by browser roles.
create or replace function public.mark_room_tested(
  p_room_id uuid,
  p_owner_id uuid,
  p_draft_version integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
begin
  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found or v_room.owner_id is distinct from p_owner_id then
    return false;
  end if;

  if v_room.draft_version is distinct from p_draft_version then
    return false;
  end if;

  perform set_config('traproom.internal_write', 'on', true);
  update public.rooms
  set last_tested_draft_version = p_draft_version
  where id = p_room_id;
  return true;
end;
$$;

-- Draft data is returned through this owner-filtered function instead of granting public
-- SELECT access to the draft column on rooms. That prevents unpublished edits leaking.
create or replace function public.get_my_rooms()
returns setof public.rooms
language sql
stable
security definer
set search_path = public
as $$
  select r.*
  from public.rooms as r
  where r.owner_id = auth.uid()
  order by r.updated_at desc;
$$;

-- Public, aggregate-only catalog. Counts come from actual sessions/completions/likes;
-- there are no seeded or fabricated statistics.
create or replace view public.published_room_catalog as
select
  r.id,
  r.code,
  r.title,
  r.description,
  r.owner_id,
  p.username as owner_username,
  r.published_revision_id,
  r.published_at,
  r.created_at,
  (
    select count(*)::integer
    from public.game_sessions gs
    where gs.room_id = r.id and gs.mode = 'play'
  ) as attempt_count,
  (
    select count(distinct gs.player_id)::integer
    from public.game_sessions gs
    where gs.room_id = r.id and gs.mode = 'play'
  ) as unique_player_count,
  (
    select count(*)::integer
    from public.room_completions rc
    where rc.room_id = r.id
  ) as clear_count,
  (
    select count(*)::integer
    from public.room_likes rl
    where rl.room_id = r.id
  ) as like_count
from public.rooms r
left join public.profiles p on p.id = r.owner_id
where r.status = 'published';

create or replace view public.room_leaderboard as
select
  rc.room_id,
  rc.player_id,
  p.username,
  rc.score,
  rc.duration_ms,
  rc.moves_count,
  rc.completed_at,
  rank() over (
    partition by rc.room_id
    order by rc.score desc, rc.duration_ms asc, rc.moves_count asc, rc.completed_at asc
  )::integer as leaderboard_rank
from public.room_completions rc
join public.rooms r on r.id = rc.room_id and r.status = 'published'
join public.profiles p on p.id = rc.player_id;

create or replace view public.global_leaderboard as
select
  rc.player_id,
  p.username,
  count(*)::integer as cleared_room_count,
  sum(rc.score)::bigint as total_score,
  rank() over (order by sum(rc.score) desc, count(*) desc, min(rc.completed_at) asc)::integer as leaderboard_rank
from public.room_completions rc
join public.rooms r on r.id = rc.room_id and r.status = 'published'
join public.profiles p on p.id = rc.player_id
group by rc.player_id, p.username;

-- RLS: every user-facing table is protected. Edge Functions use the service role only
-- for server-validated session/completion writes.
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_revisions enable row level security;
alter table public.game_sessions enable row level security;
alter table public.room_completions enable row level security;
alter table public.room_likes enable row level security;

create policy profiles_read_public
on public.profiles for select
to anon, authenticated
using (true);

create policy profiles_update_self
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy rooms_read_published_or_owned
on public.rooms for select
to anon, authenticated
using (status = 'published' or owner_id = auth.uid());

create policy rooms_insert_owned
on public.rooms for insert
to authenticated
with check (owner_id = auth.uid());

create policy rooms_update_owned
on public.rooms for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy rooms_delete_owned
on public.rooms for delete
to authenticated
using (owner_id = auth.uid());

create policy revisions_read_published_or_owned
on public.room_revisions for select
to anon, authenticated
using (
  exists (
    select 1
    from public.rooms r
    where r.id = room_revisions.room_id
      and (r.status = 'published' or r.owner_id = auth.uid())
  )
);

create policy likes_read_published
on public.room_likes for select
to anon, authenticated
using (
  exists (
    select 1 from public.rooms r
    where r.id = room_likes.room_id and r.status = 'published'
  )
);

create policy likes_insert_self_on_published
on public.room_likes for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.rooms r
    where r.id = room_likes.room_id and r.status = 'published'
  )
);

create policy likes_delete_self
on public.room_likes for delete
to authenticated
using (user_id = auth.uid());

create policy completions_read_published_or_self
on public.room_completions for select
to anon, authenticated
using (
  player_id = auth.uid()
  or exists (
    select 1 from public.rooms r
    where r.id = room_completions.room_id and r.status = 'published'
  )
);

-- Do not add client policies for game_sessions or completion writes.
-- RLS remains enabled and the service role used by Edge Functions bypasses it.

revoke all on table public.profiles from anon, authenticated;
grant select (id, username) on table public.profiles to anon, authenticated;
grant update (username) on table public.profiles to authenticated;

revoke all on table public.rooms from anon, authenticated;
grant select (
  id, owner_id, code, title, description, status,
  published_revision_id, published_at, created_at, updated_at
) on table public.rooms to anon, authenticated;
grant insert (title, description, draft) on table public.rooms to authenticated;
grant update (title, description, draft) on table public.rooms to authenticated;
grant delete on table public.rooms to authenticated;

revoke all on table public.room_revisions from anon, authenticated;
grant select on table public.room_revisions to anon, authenticated;

revoke all on table public.game_sessions from anon, authenticated;
revoke all on table public.room_completions from anon, authenticated;
grant select on table public.room_completions to anon, authenticated;
revoke all on table public.room_likes from anon, authenticated;
grant select on table public.room_likes to anon, authenticated;
grant insert (room_id) on table public.room_likes to authenticated;
grant delete on table public.room_likes to authenticated;

grant execute on function public.validate_room_layout(jsonb) to anon, authenticated;
grant execute on function public.traproom_validate_cell(jsonb, integer, integer) to anon, authenticated;
grant execute on function public.get_my_rooms() to authenticated;
grant execute on function public.publish_room(uuid) to authenticated;
revoke execute on function public.mark_room_tested(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.mark_room_tested(uuid, uuid, integer) to service_role;

revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;
revoke execute on function public.protect_and_touch_room() from public, anon, authenticated;
revoke execute on function public.touch_profile_row() from public, anon, authenticated;

revoke all on table public.published_room_catalog from public;
grant select on table public.published_room_catalog to anon, authenticated;
revoke all on table public.room_leaderboard from public;
grant select on table public.room_leaderboard to anon, authenticated;
revoke all on table public.global_leaderboard from public;
grant select on table public.global_leaderboard to anon, authenticated;

-- SOURCE: 20261130000001_profiles_entitlements.sql
-- TrapRoom account roles, country/language profiles and owner-managed entitlements.


alter table public.profiles
  add column if not exists country_code text not null default 'TR',
  add column if not exists language text not null default 'tr',
  add column if not exists avatar_url text,
  add column if not exists global_role text not null default 'player';

do $$
begin
  alter table public.profiles add constraint profiles_country_code_format check (country_code ~ '^[A-Z]{2}$');
exception when duplicate_object then null;
end
$$;

do $$
begin
  alter table public.profiles add constraint profiles_language_allowed check (language in ('tr', 'en', 'de'));
exception when duplicate_object then null;
end
$$;

do $$
begin
  alter table public.profiles add constraint profiles_global_role_allowed check (global_role in ('player', 'owner'));
exception when duplicate_object then null;
end
$$;

create table public.user_entitlements (
  user_id uuid not null references auth.users(id) on delete cascade,
  tier text not null check (tier in ('premium', 'vip')),
  expires_at timestamptz,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, tier)
);

create index user_entitlements_active_idx on public.user_entitlements (tier, expires_at);

create or replace function public.is_owner(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_user_id and p.global_role = 'owner'
  );
$$;

create or replace function public.touch_entitlement_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

create trigger user_entitlements_touch
before update on public.user_entitlements
for each row execute function public.touch_entitlement_row();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_country text;
  v_language text;
begin
  v_username := lower(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  v_country := upper(coalesce(new.raw_user_meta_data ->> 'country_code', 'TR'));
  v_language := lower(coalesce(new.raw_user_meta_data ->> 'language', 'tr'));
  if v_username !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'username must contain 3-24 letters, numbers or underscores';
  end if;
  if v_country !~ '^[A-Z]{2}$' then v_country := 'TR'; end if;
  if v_language not in ('tr', 'en', 'de') then v_language := 'tr'; end if;

  insert into public.profiles (id, username, country_code, language, global_role)
  values (new.id, v_username, v_country, v_language, 'player');
  return new;
end;
$$;

create or replace function public.grant_user_entitlement(
  p_user_id uuid,
  p_tier text,
  p_expires_at timestamptz
)
returns public.user_entitlements
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.user_entitlements;
begin
  if not public.is_owner() then
    raise exception using errcode = '42501', message = 'owner permission required';
  end if;
  if p_tier not in ('premium', 'vip') then
    raise exception using errcode = '22023', message = 'invalid entitlement';
  end if;
  insert into public.user_entitlements (user_id, tier, expires_at, granted_by)
  values (p_user_id, p_tier, p_expires_at, auth.uid())
  on conflict (user_id, tier) do update set
    expires_at = excluded.expires_at,
    granted_by = excluded.granted_by
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.get_admin_profiles()
returns table (
  id uuid,
  username text,
  country_code text,
  language text,
  global_role text,
  avatar_url text,
  premium_until timestamptz,
  vip_until timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_owner() then
    raise exception using errcode = '42501', message = 'owner permission required';
  end if;
  return query
  select p.id, p.username, p.country_code, p.language, p.global_role, p.avatar_url,
    max(e.expires_at) filter (where e.tier = 'premium'),
    max(e.expires_at) filter (where e.tier = 'vip')
  from public.profiles p
  left join public.user_entitlements e on e.user_id = p.id
  group by p.id, p.username, p.country_code, p.language, p.global_role, p.avatar_url
  order by p.created_at desc;
end;
$$;

alter table public.user_entitlements enable row level security;
create policy entitlements_read_self_or_owner
on public.user_entitlements for select
to authenticated
using (user_id = auth.uid() or public.is_owner());
create policy entitlements_owner_insert
on public.user_entitlements for insert
to authenticated
with check (public.is_owner());
create policy entitlements_owner_update
on public.user_entitlements for update
to authenticated
using (public.is_owner()) with check (public.is_owner());
create policy entitlements_owner_delete
on public.user_entitlements for delete
to authenticated
using (public.is_owner());

revoke all on table public.user_entitlements from anon, authenticated;
grant select on table public.user_entitlements to authenticated;
revoke execute on function public.grant_user_entitlement(uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.grant_user_entitlement(uuid, text, timestamptz) to authenticated;
grant execute on function public.get_admin_profiles() to authenticated;
grant execute on function public.is_owner(uuid) to anon, authenticated;
grant update (username, country_code, language, avatar_url) on table public.profiles to authenticated;
grant select (id, username, country_code, language, avatar_url, global_role, created_at) on table public.profiles to anon, authenticated;

-- SOURCE: 20261130000002_live_views_and_owner_tools.sql
-- Keep public catalog/leaderboard views aligned with profile roles and countries.


create or replace view public.published_room_catalog as
select
  r.id,
  r.code,
  r.title,
  r.description,
  r.owner_id,
  p.username as owner_username,
  r.published_revision_id,
  r.published_at,
  r.created_at,
  (
    select count(*)::integer from public.game_sessions gs
    where gs.room_id = r.id and gs.mode = 'play'
  ) as attempt_count,
  (
    select count(distinct gs.player_id)::integer from public.game_sessions gs
    where gs.room_id = r.id and gs.mode = 'play'
  ) as unique_player_count,
  (
    select count(*)::integer from public.room_completions rc
    where rc.room_id = r.id
  ) as clear_count,
  (
    select count(*)::integer from public.room_likes rl
    where rl.room_id = r.id
  ) as like_count,
  p.global_role as owner_role,
  p.country_code as owner_country,
  rr.layout as layout
from public.rooms r
left join public.profiles p on p.id = r.owner_id
left join public.room_revisions rr on rr.id = r.published_revision_id
where r.status = 'published';

create or replace view public.global_leaderboard as
with ranked_players as (
  select
    rc.player_id,
    p.username,
    count(*)::integer as cleared_room_count,
    sum(rc.score)::bigint as total_score,
    row_number() over (
      order by
        sum(rc.score) desc,
        count(*) desc,
        min(rc.completed_at) asc,
        rc.player_id asc
    )::integer as leaderboard_rank,
    p.country_code
  from public.room_completions rc
  join public.rooms r
    on r.id = rc.room_id
   and r.status = 'published'
  join public.profiles p on p.id = rc.player_id
  group by rc.player_id, p.username, p.country_code
)
select
  ranked_players.*,
  ranked_players.leaderboard_rank = 1 as is_global_champion
from ranked_players;

create or replace function public.is_global_champion(
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.global_leaderboard gl
    where gl.player_id = p_user_id
      and gl.is_global_champion = true
  );
$$;

grant execute on function public.is_global_champion(uuid) to anon, authenticated;

create or replace function public.admin_update_profile(
  p_user_id uuid,
  p_username text,
  p_country_code text,
  p_language text,
  p_avatar_url text
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
begin
  if not public.is_owner() then
    raise exception using errcode = '42501', message = 'owner permission required';
  end if;
  update public.profiles
  set username = lower(btrim(p_username)),
      country_code = upper(p_country_code),
      language = lower(p_language),
      avatar_url = nullif(btrim(p_avatar_url), '')
  where id = p_user_id
  returning * into v_profile;
  if not found then
    raise exception using errcode = '22023', message = 'profile not found';
  end if;
  return v_profile;
end;
$$;

revoke execute on function public.admin_update_profile(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_update_profile(uuid, text, text, text, text) to authenticated;

create or replace function public.get_admin_rooms()
returns table (
  id uuid,
  code text,
  title text,
  status public.room_status,
  owner_username text,
  attempt_count bigint,
  clear_count bigint,
  published_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_owner() then
    raise exception using errcode = '42501', message = 'owner permission required';
  end if;
  return query
  select r.id, r.code, r.title, r.status, p.username,
    (select count(*) from public.game_sessions gs where gs.room_id = r.id and gs.mode = 'play'),
    (select count(*) from public.room_completions rc where rc.room_id = r.id),
    r.published_at
  from public.rooms r
  left join public.profiles p on p.id = r.owner_id
  order by r.updated_at desc;
end;
$$;

create or replace function public.admin_archive_room(p_room_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_owner() then
    raise exception using errcode = '42501', message = 'owner permission required';
  end if;
  perform set_config('traproom.internal_write', 'on', true);
  update public.rooms set status = 'archived' where id = p_room_id;
  return found;
end;
$$;

revoke execute on function public.get_admin_rooms() from public, anon, authenticated;
revoke execute on function public.admin_archive_room(uuid) from public, anon, authenticated;
grant execute on function public.get_admin_rooms() to authenticated;
grant execute on function public.admin_archive_room(uuid) to authenticated;

grant select on table public.published_room_catalog to anon, authenticated;
grant select on table public.global_leaderboard to anon, authenticated;

commit;
