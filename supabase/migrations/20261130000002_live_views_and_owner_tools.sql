-- Keep public catalog/leaderboard views aligned with profile roles and countries.
begin;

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
