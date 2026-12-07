# TrapRoom

Hesap bilgilerini **slotlardan** yönetip **tahmin edilemez linklerle** teslim etmek için yapılmış Next.js + Supabase uygulaması.

- Ana sayfa + kısa menü (Nasıl Çalışır, Güvenlik, SSS, İletişim)
- `/admin` → şifre korumalı panel
  - **Bilgi Yükle:** 50 slot, aşağı ok ile açılır, metni yaz → **Kaydet/Tamam**, her zaman görünen **Tüm slotları sil**
  - **Link Oluştur:** dolu slotlardan link üretimi, tek kullanımlık seçeneği, kopyala, görüntülenme sayısı, link silme
  - **Ayarlar:** panel şifresi değiştirme + link sayfasındaki notu düzenleme
- `/l/<token>` → alıcının gördüğü mesaj sayfası: **Mesaj:** + girilen yazı + hesap değiştirme notu
- Link oluşturulan slot, panelde **üstü çizili** görünür (link silinirse çizgi kalkar)

## 0) Tek dosyayla kurulum (önerilen)

Her şey tek dosyada: **`kur.sh`**

```bash
bash kur.sh
```

Betik sırayla şunları yapar: Node kontrolü → Supabase bilgilerini sorar → `.env.local` yazar (oturum sırrını üretir) → `npm install` → SQL adımını gösterir → istersen dev sunucusunu başlatır.

Sadece SQL lazımsa:

```bash
bash kur.sh --print-sql     # Supabase SQL Editor'e yapıştırılacak SQL
```

Parametreli (sorusuz) kullanım:

```bash
bash kur.sh --url "https://xxxx.supabase.co" --key "service_role_..." --no-start
```

`--db "<postgres-connection-string>"` verirsen ve makinede `psql` varsa SQL otomatik uygulanır.

## 1) Elle kurulum

```bash
npm install
cp .env.example .env.local
```

`.env.local` dosyasını doldurun:

| Değişken | Nereden alınır |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` anahtarı (gizli!) |
| `ADMIN_SESSION_SECRET` | `openssl rand -base64 48` çıktısı |
| `ADMIN_INITIAL_PASSWORD` | Veritabanında şifre yoksa kullanılacak ilk şifre (`Lolipop9901`) |
| `NEXT_PUBLIC_SITE_URL` | Opsiyonel: `https://siten.com` (boşsa istek adresi kullanılır) |

> `service_role` anahtarı asla tarayıcıya gitmez, sadece sunucuda kullanılır. Bu anahtarı Git'e commit etmeyin.

## 2) Supabase şeması (tek sefer)

Supabase panelinde **SQL Editor → New query** açın, `supabase/schema.sql` dosyasının tamamını yapıştırıp **Run** deyin.

Bu işlem:

- `app_settings`, `slots` (1–50), `slot_links` tablolarını oluşturur
- RLS'i açar, `anon` / `authenticated` rollerinin tüm yetkilerini kaldırır (sadece `service_role` erişir)
- 50 slotu hazırlar
- Panel şifresini **hash'lenmiş** olarak yazar → **şifre: `Lolipop9901`**
- Link sayfası altındaki notu (`link_note`) ekler

Şifreyi sonradan **panel → Ayarlar** üzerinden değiştirebilirsin (veritabanındaki scrypt özeti güncellenir).

## 3) Çalıştırma

Geliştirme:

```bash
npm run dev
# http://localhost:3000
```

Canlı (production):

```bash
npm run build
npm run start
```

Vercel: depoyu import et, yukarıdaki ortam değişkenlerini ekle, deploy et. (Build komutu `npm run build`.)

> **GitHub Pages uygun değil.** Bu site sunucu tarafı çalışır (server action'lar, imzalı çerez, Supabase `service_role` anahtarı yalnızca sunucuda). Pages yalnızca statik dosya servis ettiği için `/admin`, şifre girişi ve link oluşturma Pages'te çalışmaz. Node çalıştıran bir yer kullan: Vercel, Netlify (Next.js runtime), Railway, Render veya kendi VPS'in. GitHub Actions'ı yalnızca Vercel deploy'u tetiklemek veya `npm run build` kontrolü için kullanabilirsin.

## 4) Demo modu

Ortam değişkenleri tanımlı değilse uygulama **demo modu**nda açılır: her şey çalışır ama veriler yalnızca sunucu belleğinde tutulur ve yeniden başlatınca silinir. Panelde ve giriş ekranında sarı uyarı görünür. Kalıcı kullanım için 1–2. adımları tamamlayın.

## 5) Kullanım akışı

1. `/admin` → şifre (`Lolipop9901`) → **Bilgi Yükle**
2. Slotun aşağı okuna bas, hesap bilgisini yaz, **Tamam** ile kaydet
3. **Link Oluştur** → ilgili slotun **Link oluştur** düğmesine bas
4. Açılan pencerede linki **Kopyala** → alıcıya gönder
5. Slot artık **üstü çizili** görünür; link listede görüntülenme sayısıyla birlikte durur
6. Alıcı linki açınca `Mesaj:` başlığı altında yazdığın metni, altında da hesap değiştirme notunu görür

## 6) Güvenlik özeti

- Şifre veritabanında **scrypt** özeti olarak tutulur, sabit zamanlı karşılaştırılır
- Oturum: HMAC-SHA256 imzalı, `httpOnly`, `sameSite=lax`, 8 saat ömürlü çerez
- Girişte IP başına 10 dakikada 8 hatalı deneme sınırı
- Link token'ı 192 bit rastgele (`randomBytes(24)`)
- Mesaj sayfaları `noindex, nofollow, no-cache` + `Referrer-Policy: no-referrer`
- Tablolarda RLS açık ve anon politikası yok → public anahtarla okuma imkânsız
- Link oluşturulduğu andaki içeriğin **kopyası** saklanır; sonradan slot düzenlense bile paylaşılmış link değişmez (yeni içerik için yeni link)

## 7) Dosya yapısı

```
kur.sh                       Tek dosyalık kurulum + çalıştırma betiği (SQL gömülü)
supabase/schema.sql          Supabase tabloları + RLS + başlangıç şifresi
src/lib/store.ts             Veri katmanı (Supabase / demo)
src/lib/auth.ts              Oturum çerezi, şifre kontrolü, deneme sınırı
src/lib/actions.ts           Server action'lar (kaydet, link oluştur, sil, ayarlar)
src/app/(site)/              Ana sayfa + menü sayfaları
src/app/admin/               Giriş + panel (Bilgi Yükle, Link Oluştur, Ayarlar)
src/app/l/[token]/           Alıcının gördüğü mesaj sayfası
src/components/admin/        Panel arayüz bileşenleri
```
