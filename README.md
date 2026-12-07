# SrcShop

Hesap bilgilerini **slotlardan** yönetip **tahmin edilemez linklerle** teslim etmek için yapılmış, **tamamen statik** (GitHub Pages) + **Supabase** uygulaması.

- **Site:** Ana Sayfa · Nasıl Çalışır · Güvenlik · SSS · İletişim
- **`/admin`** (şifreli):
  - **Bilgi Yükle:** 50 slot, aşağı oklu akordeon, metni yaz → **Tamam**, her zaman görünen **Tüm slotları sil**
  - **Link Oluştur:** dolu slotlardan link üretimi, tek kullanımlık seçeneği, kopyala, görüntülenme, silme
  - **Ayarlar:** panel şifresi + link sayfasındaki not
- **`/mesaj/?t=<token>`:** alıcının gördüğü sayfa → **Mesaj:** + yazılan metin + hesap değiştirme notu
- Link oluşturulan slot panelde **üstü çizili** görünür (link silinirse çizik kalkar)

Sunucu yok: `next build` statik dosya üretir, GitHub Actions bunu Pages'e yükler. Veriler Supabase'de durur; tablolar **RLS** ile korunur.

## 1) Supabase'i kur (tek sefer)

**a) Şemayı çalıştır**

Supabase → **SQL Editor → New query** → `supabase/schema.sql` içeriğini yapıştır → **Run**.

> Kopyalarken sayfa çevirisi kapalı olsun. GitHub'da dosyayı açıp sağ üstteki **Copy raw file** düğmesini kullanmak en güvenlisi. Terminalde: `bash kur.sh --print-sql`

Bu adım tabloları, 50 slotu, RLS politikalarını, mesaj fonksiyonunu ve başlangıç notunu oluşturur.

**b) Panel kullanıcısını oluştur**

Supabase → **Authentication → Users → Add user**

- Email: `admin@traproom.app`
- Password: `Lolipop9901`
- **Auto Confirm User** işaretli olsun

**c) Kayıtları kapat**

Supabase → **Authentication → Providers → Email** → *Allow new users to sign up* = **kapalı**.
Böylece panele yalnızca senin hesabın girebilir.

## 2) GitHub Pages'e yayınla

Depoda `.github/workflows/deploy-pages.yml` hazır: `main`'e her push'ta statik build alıp Pages'e yükler.

1. **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. `main`'e push (veya Actions → *Deploy SrcShop to GitHub Pages* → **Run workflow**)
3. Site: `https://srcshop1.github.io/<repo-adı>/`
4. Panel: `https://srcshop1.github.io/<repo-adı>/admin/` → şifre **`Lolipop9901`**

> **Repo adını değiştirirsen site adresi de değişir.** Workflow alt dizini reponun adından otomatik alır (`/<repo>/`). Yeniden adlandırdıktan sonra Actions → *Deploy SrcShop to GitHub Pages* → **Run workflow** demen yeterli.')

## 3) Lokal geliştirme

```bash
bash kur.sh          # npm install + http://localhost:3000
# veya
npm install && npm run dev
```

Pages build'ini lokalde denemek:

```bash
npm run build:pages   # çıktı: ./out
```

## 4) Yapılandırma

| Ne | Nerede |
| --- | --- |
| Supabase URL + publishable anahtar | `src/lib/config.ts` |
| Admin e-postası (giriş) | `src/lib/config.ts` (`ADMIN_EMAIL`) |
| Panelin erişebileceği hesap | `tr_settings.admin_email` (Supabase) — config'teki e-posta ile aynı olmalı |
| Link notu | Panel → Ayarlar (veya `tr_settings.link_note`) |
| Pages alt dizini | `NEXT_PUBLIC_BASE_PATH=/TrapRoom` (workflow verir) |

`service_role` / `sb_secret_` anahtarı bu projede kullanılmaz; repoya veya tarayıcıya koymayın.

## 5) Güvenlik modeli

- Tablolarda RLS açık; erişim yalnızca `tr_settings.admin_email` ile eşleşen **authenticated** oturuma açık (`tr_is_admin()`).
- `anon` rolünün tablo yetkisi yok → publishable anahtarla veri okunamaz.
- Mesaj içeriği yalnızca `tr_get_message(token)` fonksiyonundan gelir; 192 bit rastgele token bilinmeden içerik dönmez.
- Link token'ı 24 rastgele bayttan üretilir; tek kullanımlık seçeneği vardır.
- Mesaj sayfası `noindex, nofollow, no-cache` + `no-referrer`.
- Şifre Supabase Auth'ta şifrelenmiş olarak saklanır; uygulama şifreyi hiç görmez.
- Link oluşturulduğu andaki metnin kopyası saklanır; slot sonradan değişse de paylaşılmış link değişmez.

## 6) Dosya yapısı

```
.github/workflows/deploy-pages.yml   Statik build + Pages deploy
supabase/schema.sql                  Tablolar, RLS, mesaj fonksiyonu, 50 slot
kur.sh                               Lokal yardımcı (SQL yazdır / dev / build)
src/lib/config.ts                    Supabase URL, publishable anahtar, admin e-posta
src/lib/api.ts                       Supabase çağrıları (slot, link, ayar, mesaj)
src/app/admin/                       Giriş + panel (Bilgi Yükle, Link Oluştur, Ayarlar)
src/app/mesaj/                       Alıcının gördüğü mesaj sayfası
src/app/(site)/                      Ana sayfa + menü sayfaları
```
