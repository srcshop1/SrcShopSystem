-- ============================================================
--  TrapRoom · Supabase şeması (GitHub Pages / statik site sürümü)
--
--  Supabase Dashboard > SQL Editor > New query >
--  bu dosyanın TAMAMINI yapıştır > Run
--
--  Not: Sayfa çevirisi açıkken kopyalamayın; SQL bozulur.
--       Kopyalamadan önce çeviri simgesinden "Orijinali göster" seçin.
--
--  Bu şema tekrar çalıştırılabilir (idempotent).
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1) AYARLAR
--    admin_email : panele erişebilecek tek hesap
--    link_note   : her mesajın altında görünen not
-- ------------------------------------------------------------
create table if not exists public.tr_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

insert into public.tr_settings (key, value)
values ('admin_email', 'admin@traproom.app')
on conflict (key) do nothing;

insert into public.tr_settings (key, value)
values (
  'link_note',
  E'Hesap Bilgilerini Değiştirmek İçin;\n\nSize verilen mail hesabı aslında yok, onu siz gmail uygulaması üzerinden oluşturup, CPM bilgilerini kendi üzerinize alabilirsiniz\n\nProfilimize Olumlu Değerlendirme Yaparsanız Çok Sevinirim ☺️'
)
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- 2) SLOTLAR (1..50)
-- ------------------------------------------------------------
create table if not exists public.tr_slots (
  slot_no    integer primary key check (slot_no between 1 and 50),
  content    text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.tr_slots (slot_no)
select generate_series(1, 50)
on conflict (slot_no) do nothing;

-- ------------------------------------------------------------
-- 3) LİNKLER (her link oluşturulduğu andaki metnin kopyasını taşır)
-- ------------------------------------------------------------
create table if not exists public.tr_links (
  id         uuid primary key default gen_random_uuid(),
  token      text not null unique,
  slot_no    integer not null references public.tr_slots(slot_no) on delete cascade,
  content    text not null,
  views      integer not null default 0,
  max_views  integer,                 -- null = sınırsız, 1 = tek kullanımlık
  revoked    boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists tr_links_created_at_idx on public.tr_links (created_at desc);
create index if not exists tr_links_slot_no_idx on public.tr_links (slot_no);

-- ------------------------------------------------------------
-- 4) RLS
-- ------------------------------------------------------------
alter table public.tr_settings enable row level security;
alter table public.tr_slots    enable row level security;
alter table public.tr_links    enable row level security;

drop policy if exists tr_admin_settings on public.tr_settings;
drop policy if exists tr_admin_slots    on public.tr_slots;
drop policy if exists tr_admin_links    on public.tr_links;

-- Tablolara anon erişimi kapalı; sadece "authenticated" rolü deneyebilir.
revoke all on public.tr_settings from anon;
revoke all on public.tr_slots    from anon;
revoke all on public.tr_links    from anon;

grant select, insert, update, delete on public.tr_settings to authenticated;
grant select, insert, update, delete on public.tr_slots    to authenticated;
grant select, insert, update, delete on public.tr_links    to authenticated;

-- ------------------------------------------------------------
-- 5) ADMIN KONTROLÜ
--    Yalnızca tr_settings.admin_email ile eşleşen oturum admin sayılır.
-- ------------------------------------------------------------
create or replace function public.tr_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tr_settings s
    where s.key = 'admin_email'
      and lower(s.value) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.tr_is_admin() from public;
grant execute on function public.tr_is_admin() to authenticated;

create policy tr_admin_settings on public.tr_settings
  for all to authenticated
  using (public.tr_is_admin())
  with check (public.tr_is_admin());

create policy tr_admin_slots on public.tr_slots
  for all to authenticated
  using (public.tr_is_admin())
  with check (public.tr_is_admin());

create policy tr_admin_links on public.tr_links
  for all to authenticated
  using (public.tr_is_admin())
  with check (public.tr_is_admin());

-- ------------------------------------------------------------
-- 6) HERKESE AÇIK MESAJ FONKSİYONU
--    Link sayfası bu fonksiyonu çağırır: token doğruysa içeriği döner,
--    görüntüleme sayacını artırır. Token bilinmeden veri alınamaz.
-- ------------------------------------------------------------
drop function if exists public.tr_get_message(text);

create or replace function public.tr_get_message(p_token text)
returns table (
  status         text,
  content        text,
  note           text,
  view_count     integer,
  max_view_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  rec       public.tr_links;
  note_text text;
begin
  if p_token is null or length(p_token) < 10 then
    return query select 'not_found'::text, null::text, null::text, 0, null::integer;
    return;
  end if;

  if not exists (select 1 from public.tr_links where token = p_token) then
    return query select 'not_found'::text, null::text, null::text, 0, null::integer;
    return;
  end if;

  select * into rec from public.tr_links where token = p_token;

  if rec.revoked then
    return query select 'revoked'::text, null::text, null::text, rec.views, rec.max_views;
    return;
  end if;

  if rec.max_views is not null and rec.views >= rec.max_views then
    return query select 'used'::text, null::text, null::text, rec.views, rec.max_views;
    return;
  end if;

  update public.tr_links set views = views + 1 where id = rec.id;

  select value into note_text from public.tr_settings where key = 'link_note';

  return query
    select 'ok'::text, rec.content, coalesce(note_text, ''), rec.views + 1, rec.max_views;
end;
$$;

revoke all on function public.tr_get_message(text) from public;
grant execute on function public.tr_get_message(text) to anon, authenticated;
