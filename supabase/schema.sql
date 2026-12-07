-- ============================================================
--  TrapRoom · Supabase şeması
--  Supabase Dashboard > SQL Editor > New query > bu dosyayı yapıştır > Run
--  Tekrar çalıştırılabilir (idempotent).
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1) AYARLAR  (admin şifresi + link notu)
-- ------------------------------------------------------------
create table if not exists public.app_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 2) SLOTLAR  (1..50)  — hesap bilgileri burada tutulur
-- ------------------------------------------------------------
create table if not exists public.slots (
  slot_no    integer primary key check (slot_no between 1 and 50),
  content    text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.slots (slot_no)
select generate_series(1, 50)
on conflict (slot_no) do nothing;

-- ------------------------------------------------------------
-- 3) LİNKLER  (her link bir slotun anlık kopyasını taşır)
-- ------------------------------------------------------------
create table if not exists public.slot_links (
  id         uuid primary key default gen_random_uuid(),
  token      text not null unique,
  slot_no    integer not null references public.slots(slot_no) on delete cascade,
  content    text not null,
  views      integer not null default 0,
  max_views  integer,                 -- null = sınırsız, 1 = tek kullanımlık
  revoked    boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists slot_links_created_at_idx on public.slot_links (created_at desc);
create index if not exists slot_links_slot_no_idx on public.slot_links (slot_no);

-- ------------------------------------------------------------
-- 4) RLS  — tablolara SADECE service_role erişebilir.
--    (Politika tanımlamıyoruz: anon/authenticated anahtarıyla kimse okuyamaz.)
-- ------------------------------------------------------------
alter table public.app_settings enable row level security;
alter table public.slots        enable row level security;
alter table public.slot_links   enable row level security;

revoke all on public.app_settings from anon, authenticated;
revoke all on public.slots        from anon, authenticated;
revoke all on public.slot_links   from anon, authenticated;

-- ------------------------------------------------------------
-- 5) BAŞLANGIÇ ŞİFRESİ
--    Şifre: Lolipop9901  (scrypt ile hash'lenmiş hâli)
--    Panelden (/admin/ayarlar) istediğin zaman değiştirebilirsin.
-- ------------------------------------------------------------
insert into public.app_settings (key, value)
values (
  'password_hash',
  'scrypt$16384$8$1$d5ed47eed049fb19616ea14a211b50fb$be43335f98be407eeb90a0cb683bc8de61a069c52672b3862ad4d4c136f8c8c07c044f991aa88549ea4831cfc7338213301c0544aa9e85b10c629efecd2982c7'
)
on conflict (key) do nothing;

-- Link sayfasının altında görünen not (panelden düzenlenebilir)
insert into public.app_settings (key, value)
values (
  'link_note',
  E'Hesap Bilgilerini Değiştirmek İçin;\n\nSize verilen mail hesabı aslında yok, onu siz gmail uygulaması üzerinden oluşturup, CPM bilgilerini kendi üzerinize alabilirsiniz\n\nProfilimize Olumlu Değerlendirme Yaparsanız Çok Sevinirim ☺️'
)
on conflict (key) do nothing;
