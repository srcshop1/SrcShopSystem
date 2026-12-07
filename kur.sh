#!/usr/bin/env bash
# ============================================================
#  TrapRoom · tek dosyalık kurulum + çalıştırma betiği
#
#  Kullanım:
#    bash kur.sh                    # interaktif kurulum, sonunda dev sunucusu
#    bash kur.sh --print-sql        # Supabase SQL Editor'e yapıştırılacak SQL'i yazdırır
#    bash kur.sh --url ... --key ... [--secret ...] [--db ...] [--no-start] [--no-install]
#
#  Not: Supabase bilgileri verilmezse site "demo modu"nda açılır.
# ============================================================
set -euo pipefail
cd "$(dirname "$0")"

# ---------- biçimlendirme ----------
if [ -t 1 ]; then
  C1=$'\033[1;35m'; C2=$'\033[32m'; C3=$'\033[33m'; C4=$'\033[31m'; C0=$'\033[0m'
else
  C1=""; C2=""; C3=""; C4=""; C0=""
fi
step() { printf '\n%s▸ %s%s\n' "$C1" "$*" "$C0"; }
ok()   { printf '  %s✓%s %s\n' "$C2" "$C0" "$*"; }
note() { printf '  %s·%s %s\n' "$C3" "$C0" "$*"; }
die()  { printf '  %s✗%s %s\n' "$C4" "$C0" "$*" >&2; exit 1; }

# ---------- Supabase şeması (supabase/schema.sql ile aynı) ----------
SCHEMA_SQL=$(cat <<'TRAPROOM_SQL'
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

TRAPROOM_SQL
)

# ---------- argümanlar ----------
URL=""; KEY=""; SECRET=""; DB=""; SITE_URL_IN=""
NO_START=0; NO_INSTALL=0; PRINT_SQL=0

while [ $# -gt 0 ]; do
  case "$1" in
    --url)        URL="${2:-}"; shift 2 ;;
    --key)        KEY="${2:-}"; shift 2 ;;
    --secret)     SECRET="${2:-}"; shift 2 ;;
    --db)         DB="${2:-}"; shift 2 ;;
    --site-url)   SITE_URL_IN="${2:-}"; shift 2 ;;
    --no-start)   NO_START=1; shift ;;
    --no-install) NO_INSTALL=1; shift ;;
    --print-sql)  PRINT_SQL=1; shift ;;
    -h|--help)
      cat <<'HELP'
TrapRoom kurulum betiği

  bash kur.sh                          interaktif kurulum + dev sunucusu
  bash kur.sh --print-sql              Supabase SQL Editor için SQL'i yazdırır
  bash kur.sh --no-start               kurar, sunucuyu başlatmaz
  bash kur.sh --no-install             npm install'ı atlar

Parametreler:
  --url <project-url>     Supabase Project URL
  --key <service-role>    Supabase service_role anahtarı
  --secret <metin>        Oturum çerezi imzası (boşsa üretilir)
  --db <connection-url>   Postgres bağlantı adresi (psql varsa SQL'i uygular)
  --site-url <adres>      Linklerde görünecek site adresi
HELP
      exit 0 ;;
    *) die "Bilinmeyen parametre: $1 (--help yazdır)" ;;
  esac
done

if [ "$PRINT_SQL" -eq 1 ]; then
  printf '%s\n' "$SCHEMA_SQL"
  exit 0
fi

# ---------- .env.local'daki mevcut değerler ----------
env_get() {
  [ -f .env.local ] || return 0
  sed -n "s/^$1=//p" .env.local | head -1
}

[ -n "$URL" ]      || URL="${NEXT_PUBLIC_SUPABASE_URL:-$(env_get NEXT_PUBLIC_SUPABASE_URL)}"
[ -n "$KEY" ]      || KEY="${SUPABASE_SERVICE_ROLE_KEY:-$(env_get SUPABASE_SERVICE_ROLE_KEY)}"
[ -n "$SECRET" ]   || SECRET="${ADMIN_SESSION_SECRET:-$(env_get ADMIN_SESSION_SECRET)}"
[ -n "$SITE_URL_IN" ] || SITE_URL_IN="${NEXT_PUBLIC_SITE_URL:-$(env_get NEXT_PUBLIC_SITE_URL)}"

# ---------- 1) ortam kontrolü ----------
step "1/5 · Ortam kontrolü"
[ -f package.json ] || die "package.json bulunamadı. Bu betiği proje kök klasöründe çalıştır."
command -v node >/dev/null 2>&1 || die "Node.js bulunamadı. https://nodejs.org (18+) kurup tekrar dene."
command -v npm  >/dev/null 2>&1 || die "npm bulunamadı. Node.js kurulumuna dahildir."
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 18 ] || die "Node.js sürümü çok eski ($(node -v)). 18 veya üzeri gerekiyor."
ok "Node $(node -v) · npm $(npm -v)"

# ---------- 2) Supabase bilgileri ----------
step "2/5 · Supabase bağlantısı"
if [ -t 0 ] && { [ -z "$URL" ] || [ -z "$KEY" ]; }; then
  note "Supabase → Project Settings → API ekranındaki iki değeri gir."
  note "Boş bırakırsan site demo modunda açılır (veriler kalıcı olmaz)."
  if [ -z "$URL" ]; then printf '  Project URL: '; read -r URL || true; fi
  if [ -z "$KEY" ]; then printf '  service_role anahtarı: '; read -r KEY || true; fi
fi

if [ -n "$URL" ] && [ -n "$KEY" ]; then
  ok "Supabase: $(printf '%s' "$URL" | sed 's#^https\?://##')"
  note "service_role anahtarı: $(printf '%s' "$KEY" | cut -c1-6)…$(printf '%s' "$KEY" | rev | cut -c1-4 | rev) (gizli)"
else
  note "Supabase bilgisi yok → demo modu. Sonradan .env.local dosyasına ekleyebilirsin."
fi

if [ -z "$SECRET" ]; then
  if command -v openssl >/dev/null 2>&1; then
    SECRET="$(openssl rand -base64 48 | tr -d '\n')"
  else
    SECRET="$(node -e 'console.log(require("crypto").randomBytes(48).toString("base64"))')"
  fi
  note "Oturum imzası için ADMIN_SESSION_SECRET üretildi."
fi

# ---------- 3) .env.local ----------
step "3/5 · .env.local dosyası"
if [ -f .env.local ]; then
  cp .env.local ".env.local.bak-$(date +%Y%m%d%H%M%S)"
  note "Eski .env.local yedeklendi."
fi
{
  printf 'NEXT_PUBLIC_SUPABASE_URL=%s\n' "$URL"
  printf 'SUPABASE_SERVICE_ROLE_KEY=%s\n' "$KEY"
  printf 'ADMIN_SESSION_SECRET=%s\n' "$SECRET"
  printf 'ADMIN_INITIAL_PASSWORD=%s\n' "${ADMIN_INITIAL_PASSWORD:-Lolipop9901}"
  printf 'NEXT_PUBLIC_SITE_URL=%s\n' "$SITE_URL_IN"
} > .env.local
chmod 600 .env.local
ok "Yazıldı: .env.local"

# ---------- 4) bağımlılıklar ----------
step "4/5 · Bağımlılıklar"
if [ "$NO_INSTALL" -eq 1 ]; then
  note "npm install atlandı (--no-install)."
else
  npm install --no-audit --no-fund
  ok "Paketler kuruldu."
fi

# ---------- 5) veritabanı şeması ----------
step "5/5 · Supabase şeması"
SCHEMA_DONE=0
if [ -n "$DB" ]; then
  if command -v psql >/dev/null 2>&1; then
    note "Şema DATABASE_URL üzerinden uygulanıyor…"
    if printf '%s\n' "$SCHEMA_SQL" | psql "$DB" -v ON_ERROR_STOP=1 -q -f - >/dev/null; then
      ok "Tablolar, RLS ve başlangıç şifresi hazır."
      SCHEMA_DONE=1
    else
      note "psql ile uygulanamadı, manuel adıma geçiliyor."
    fi
  else
    note "psql bulunamadı, manuel adıma geçiliyor."
  fi
fi

if [ "$SCHEMA_DONE" -eq 0 ]; then
  if [ -n "$URL" ]; then
    printf '\n  %sSQL%s  Supabase → SQL Editor → New query → aşağıdaki komutun çıktısını yapıştır → Run:\n' "$C1" "$C0"
    printf '        %sbash kur.sh --print-sql%s\n' "$C2" "$C0"
    printf '        %s(aynı SQL dosyası: supabase/schema.sql)%s\n' "$C3" "$C0"
    note "SQL bir kez çalıştırılacak; 50 slotu, tabloları ve Lolipop9901 şifresini kurar."
  else
    note "Demo modunda şema gerekmez."
  fi
fi

# ---------- bitti ----------
printf '\n%s━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━%s\n' "$C2" "$C0"
printf '  Hazır. Panel: http://localhost:3000/admin\n'
printf '  Şifre: %s (Ayarlar sayfasından değiştirilebilir)\n' "${ADMIN_INITIAL_PASSWORD:-Lolipop9901}"
printf '%s━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━%s\n' "$C2" "$C0"

if [ "$NO_START" -eq 1 ]; then
  printf '\n  Başlatmak için: %snpm run dev%s\n' "$C2" "$C0"
  exit 0
fi

if [ -t 0 ]; then
  printf '\n  Geliştirme sunucusu başlatılsın mı? [E/h]: '
  read -r START_ANSWER || true
  case "${START_ANSWER:-e}" in
    [eEyY]*) exec npm run dev ;;
    *) printf '  Atlandı. Başlatmak için: npm run dev\n' ;;
  esac
else
  printf '\n  Başlatmak için: %snpm run dev%s\n' "$C2" "$C0"
fi
