-- TrapRoom account roles, country/language profiles and owner-managed entitlements.
begin;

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

commit;
