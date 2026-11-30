# TrapRoom

TrapRoom, oyuncuların 20–40 saniyelik tuzak odaları tasarlayıp yayınladığı ve başkalarının odalarından kaçtığı mobil öncelikli React/Vite uygulamasıdır.

Bu sürümde **web sitesi ve Supabase bağlantı kodu oluşturuldu**. Ancak gerçek Supabase verisinin kullanılabilmesi için aşağıdaki migration ve Edge Function komutlarının proje sahibi tarafından bir kez çalıştırılması gerekir. Daha önce çalıştırılmadıysa sorun değil; sıfırdan şu adımlarla yapılabilir.

## Özellikler

- Türkçe, İngilizce ve Almanca dil seçimi; bayraklı arayüz
- 70+ ülke ile kayıt formu ve ülke sıralaması
- Supabase Auth ile kayıt, giriş, e-posta doğrulama, şifre sıfırlama ve şifre değiştirme
- Profil adı, ülke ve avatar URL’si düzenleme
- Oda kodu/linki için altyapı
- Oda keşfi, beğeni, oyun oturumu ve liderlik görünümleri
- Dokunmatik oyun tahtası ve klavye kontrolleri
- Oda tasarımcısında 120+ malzeme
- Duvar, anahtar, çıkış ve en az iki görünür tuzak validasyonu
- Taslak kaydetme, sunucu doğrulamalı test ve test edilmeden yayınlamayı engelleyen RPC
- Sunucuda hareket replay’i, server time ile skor hesaplama ve aynı odadan sınırsız puanı engelleyen unique kural
- Global #1 için dinamik KING rozeti; #2–3 için etiketsiz küçük XP ayrıcalıkları
- Ülke #1 için tag’siz küçük sezon bonusu
- OWNER için hologram renk geçişli rozet ve ayrı yönetim paneli
- OWNER panelinde kullanıcı arama, profil düzenleme ve süreli / kalıcı Premium-VIP verme
- VIP, Premium’dan daha yüksek ayrıcalık seviyesidir
- Güvenli hesap silme Edge Function’ı
- Capacitor’a dönüştürülebilecek mobil uyumlu Vite yapısı

## Supabase bilgileri

```text
Project ref: lqleyxgmqttbrvpcbfsv
Project URL: https://lqleyxgmqttbrvpcbfsv.supabase.co
```

Publishable key `.env.local` içinde kullanılır. Publishable anahtar frontend’de kullanılabilen anahtardır; **service role key, database password veya yönetici şifresi frontend’e/GitHub’a konmaz**.

## İlk kurulum — sırayla

### 1. Supabase Auth

Dashboard → **Authentication → Providers → Email**:

- Email provider: Enabled
- Confirm email: Enabled
- Minimum password: en az 8 karakter

Dashboard → **Authentication → URL Configuration** bölümüne ileride şu adresleri ekle:

```text
http://localhost:5173/auth/callback
https://CANLI-DOMAIN/auth/callback
```

E-posta doğrulama ve şifre sıfırlama için canlı yayında özel SMTP (Resend, Brevo, Postmark, SendGrid veya SES) önerilir.

### 2. Migration’ları uygula

Repository kökünde Supabase CLI ile:

```bash
supabase login
supabase link --project-ref lqleyxgmqttbrvpcbfsv
supabase db push
```

Üç migration toplam yaklaşık 1.077 satırdır ve şunları oluşturur: kullanıcı/profil tabloları, oda ve revision tabloları, oyun oturumları, doğrulanmış skorlar, beğeniler, RLS politikaları, liderlik görünümleri, Premium/VIP entitlement sistemi ve OWNER RPC’leri.

SQL Editor kullanacaksan **tek dosya** hazırdır:

```text
supabase/traproom-all-in-one.sql
```

Bu dosyanın tamamını Supabase Dashboard → **SQL Editor** bölümüne tek seferde yapıştırıp **Run** tuşuna bas. `npm install`, `supabase link` veya `supabase functions deploy` komutları SQL Editor’a değil, bilgisayarının terminaline yazılır.

CLI kullanmak istersen migration dosyaları sırayla uygulanır:

```text
supabase/migrations/20261130000000_trap_room_backend.sql
supabase/migrations/20261130000001_profiles_entitlements.sql
supabase/migrations/20261130000002_live_views_and_owner_tools.sql
```

Mevcut tabloların varsa önce yedek al; migration mevcut yapıyla çakışırsa körlemesine silme işlemi yapma.

### 3. Edge Function’ları deploy et

```bash
supabase functions deploy game-session
supabase functions deploy delete-account
```

Fonksiyonlar Supabase’in yönetilen ortamındaki otomatik secret’ları kullanır:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Bunları kaynak koda yazma ve sohbet üzerinden gönderme.

### 4. Luzy OWNER hesabını oluştur

Kullanıcının istediği `Luzy` hesabı güvenlik nedeniyle kaynak koduna veya frontend’e şifre olarak yazılmadı. Hesabı bir kez, service role anahtarını yalnızca kendi terminalinde kullanarak oluştur:

```bash
SUPABASE_URL="https://lqleyxgmqttbrvpcbfsv.supabase.co" \\
SUPABASE_SERVICE_ROLE_KEY="TERMINALDEKİ_SERVICE_ROLE_KEY" \\
OWNER_EMAIL="OWNER_EMAIL" \\
OWNER_PASSWORD="OWNER_PASSWORD" \\
OWNER_USERNAME="Luzy" \\
npm run setup:owner
```

`OWNER_PASSWORD` değerini komuta sen yazarsın; repository’ye kaydedilmez. Script:

- Kullanıcı yoksa Auth hesabını oluşturur
- Varsa parolasını günceller
- E-posta doğrulamasını tamamlanmış yapar
- `profiles.global_role = owner` yapar
- TR ülke ve Türkçe profilini ayarlar

Bu işlem yapılmadan hiçbir hesabın otomatik olarak oluşturulduğunu iddia etmiyoruz.

## Frontend’i çalıştırma

```bash
npm install
cp .env.example .env.local
```

`.env.local` içine proje bilgilerini gir:

```env
VITE_SUPABASE_URL=https://lqleyxgmqttbrvpcbfsv.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

Ardından:

```bash
npm run dev
```

Uygulama `http://localhost:5173` üzerinde açılır. Canlı bağlantı yapılandırılmışsa giriş yapılmadan kullanıcıya ait oyun/profil verisi gösterilmez; migration eksikse arayüz üstünde açıkça uyarı çıkar.

## Güvenlik notları

- OWNER yetkisi frontend’den seçilemez; yalnızca service role ile yapılan kurulum veya veritabanı fonksiyonu ile verilir.
- `rooms.status`, yayınlanmış revision, test version ve skor alanları client tarafından değiştirilemez.
- Skor telefondan kabul edilmez. `game-session` Edge Function’ı sunucu snapshot’ı ve sunucu saatinden hareket replay’i yapar.
- `room_completions` üzerinde oyuncu + oda unique kuralı vardır.
- OWNER işlemleri `is_owner()` kontrolü yapan SECURITY DEFINER RPC’leri üzerinden yapılır.
- Hesap silme mevcut parola ve kullanıcı adı doğrulaması ister; sonra Auth kullanıcısını cascade ile siler.
- Kalan riskler: geçerli bir yolu önceden hesaplamak, hesap paylaşmak ve otomasyon kullanmak tamamen ortadan kaldırılamaz. Rate limit ve davranış analizi ileride eklenebilir.

## Mobil / Android

Frontend Capacitor’a hazır olacak şekilde web standardı ve mobil kırılımlarla yazıldı. Web bağlantısı doğrulandıktan sonra:

```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init TrapRoom com.traproom.app --web-dir dist
npx cap add android
npx cap copy
npx cap open android
```

Android Studio’dan signed **AAB** üretilebilir. Android deep link’i kesinleşince Supabase Redirect URL listesine uygulama scheme’i eklenmelidir.

## Test edilenler

- `npm run build` başarılı
- TypeScript strict derleme başarılı
- Vite production bundle oluşturuldu
- Migration dosyaları PostgreSQL parser’dan geçti
- Supabase hostuna canlı migration/deploy yapılmadı; bu adımlar yukarıdaki komutlarla proje sahibi tarafından çalıştırılmalıdır
