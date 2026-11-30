# TrapRoom — Supabase backend hazırlığı

Bu dalda **mobil oyun sitesi/frontend’i oluşturulmadı**. Yalnızca TrapRoom’un Supabase backend sözleşmesi hazırlanıyor: veritabanı şeması, RLS, yayınlama kuralları ve sunucu doğrulamalı Edge Functions.

## Proje bilgisi

Supabase project ref:

```text
lqleyxgmqttbrvpcbfsv
```

Project URL:

```text
https://lqleyxgmqttbrvpcbfsv.supabase.co
```

Publishable key repository’ye yazılmadı. Frontend yapılırken yalnızca `.env.local` içinde kullanılacak; `service_role` anahtarı hiçbir zaman frontend’e veya GitHub’a konmayacak.

## Hazırlanan dosyalar

- `supabase/migrations/20261130000000_trap_room_backend.sql`
  - Kullanıcı profilleri ve benzersiz kullanıcı adları
  - Taslak odalar ve sürümler
  - Yayınlanmış, değiştirilemez oda revizyonları
  - Oda beğenileri
  - Oyun oturumları ve sunucu tarafından doğrulanan tamamlamalar
  - Oda ve genel liderlik görünümleri
  - RLS politikaları ve oda yayınlama RPC’si
- `supabase/functions/game-session/index.ts`
  - Yayınlanmış oda veya sahibin taslağı için oturum başlatır
  - Hareketleri sunucuda tekrar oynatır
  - Anahtar, duvar, tuzak ve çıkış kurallarını sunucuda kontrol eder
  - Skoru telefondan kabul etmez; süre ve hareket sayısından sunucu üretir
  - Aynı oyuncunun aynı odadan birden fazla puan almasını engeller
- `supabase/functions/delete-account/index.ts`
  - Kullanıcı adı + mevcut parola ile yeniden doğrulama ister
  - Başarılı doğrulamadan sonra hesabı Supabase Auth üzerinden siler
  - Profil, oda, oturum ve skor kayıtları foreign key cascade ile temizlenir
- `supabase/functions/_shared/`
  - CORS ve Supabase servis istemcisi yardımcıları
- `supabase/config.toml`
  - İki function için JWT doğrulamasını açık tutar

## Supabase Dashboard’da yapılacaklar

1. **Authentication → Providers → Email** bölümünde Email provider’ı aç.
2. **Confirm email** seçeneğini aç.
3. Geliştirmede Supabase’in e-posta servisi kullanılabilir. Gerçek kullanımda Authentication → SMTP bölümünde Resend, Brevo, Postmark, SendGrid veya SES gibi bir SMTP sağlayıcısı tanımla.
4. Site henüz yapılmadığı için Site URL ve Redirect URL’leri şimdilik kesinleştirme. Frontend hazır olunca en azından şunlar eklenecek:

   ```text
   http://localhost:5173/auth/callback
   https://CANLI-DOMAIN/auth/callback
   ```

5. Kullanıcı kayıt isteğinde `raw_user_meta_data.username` gönderilmesi gerekir. Migration bunu otomatik olarak `profiles` satırına dönüştürür. Kullanıcı adı kuralı: 3–24 karakter, İngilizce harf, rakam ve `_`.

## Migration’ı uygulama

Supabase CLI kurulu değilse resmi kurulum adımlarını takip et. Sonra repository kökünde:

```bash
supabase login
supabase link --project-ref lqleyxgmqttbrvpcbfsv
supabase db push
```

`supabase db push` çalıştırmadan önce migration dosyasını gözden geçir. Bu işlem mevcut bir projedeki aynı isimli tablolarla çakışırsa durur; mevcut veritabanını silmek için komut çalıştırma.

Dashboard’ın **SQL Editor** bölümünü kullanacaksan migration dosyasının tamamını tek seferde çalıştır. Önce boş veya yedeklenmiş bir proje üzerinde denemek daha güvenlidir.

## Edge Functions’ı yayınlama

Migration başarılı olduktan sonra:

```bash
supabase functions deploy game-session
supabase functions deploy delete-account
```

Function’lar Supabase’in yönetilen ortamındaki şu secret’ları kullanır:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Bunlar kaynak koda yazılmamalı ve bana gönderilmemeli. `service_role` yalnızca Edge Function ortamında kalır.

## Function API sözleşmesi

### Oturum başlatma

Endpoint:

```text
POST https://lqleyxgmqttbrvpcbfsv.supabase.co/functions/v1/game-session
Authorization: Bearer USER_ACCESS_TOKEN
Content-Type: application/json
```

Yayınlanmış oda:

```json
{
  "action": "start",
  "roomId": "ROOM_UUID",
  "mode": "play"
}
```

Oda koduyla da `roomId` yerine `code` gönderilebilir. Oda sahibi taslağını test etmek için:

```json
{
  "action": "start",
  "roomId": "ROOM_UUID",
  "mode": "owner_test"
}
```

Başarılı cevapta bir `sessionId` ve sunucunun kullandığı immutable layout snapshot’ı döner.

### Oturumu bitirme

```json
{
  "action": "finish",
  "sessionId": "SESSION_UUID",
  "moves": ["right", "right", "down", "left"]
}
```

Geçerli hareketler `up`, `down`, `left`, `right` değerleridir. Duvara veya oda dışına hareket denemesi konumu değiştirmez ancak hareket sayılır. İstemcinin gönderdiği skor, süre veya başarı bayrağı dikkate alınmaz.

Oda sahibi test oturumunu sunucuda başarıyla tamamladığında, yalnızca aynı `draft_version` hâlâ geçerliyse oda `last_tested_draft_version` ile işaretlenir. Taslak değişirse trigger tekrar test zorunluluğu oluşturur.

### Oda yayınlama

Frontend daha sonra şu RPC’yi çağıracak:

```text
supabase.rpc('publish_room', { p_room_id: roomId })
```

RPC şunları zorunlu kılar:

- Odayı çağıran kullanıcının sahibi olması
- Layout’un geçerli olması
- En az bir duvar bulunması
- En az iki tuzak bulunması
- Anahtar, çıkış ve başlangıç noktalarının çakışmaması
- Güncel taslağın başarıyla test edilmiş olması

Yayınlama immutable bir `room_revisions` satırı oluşturur. Oda sahibi sonraki taslağı düzenlerse önceki yayınlanmış sürüm oyunculara açık kalır; yeni sürüm ancak yeniden test edilip yayınlandıktan sonra görünür.

## Layout formatı

```json
{
  "version": 1,
  "width": 6,
  "height": 10,
  "start": { "x": 0, "y": 0 },
  "key": { "x": 2, "y": 4 },
  "exit": { "x": 5, "y": 9 },
  "walls": [{ "x": 1, "y": 1 }],
  "traps": [
    { "x": 3, "y": 4, "type": "spike" },
    { "x": 4, "y": 7, "type": "saw" }
  ]
}
```

Boyut sınırları: genişlik 4–12, yükseklik 6–20. Desteklenen tuzak türleri: `spike`, `saw`, `fire`.

## RLS ve hile sınırı

- Kullanıcı yalnızca kendi profil kullanıcı adını güncelleyebilir.
- Oda sahibi yalnızca kendi oda taslağını, başlığını ve açıklamasını değiştirebilir.
- `status`, yayın revizyonu, test sürümü ve istatistik alanları client tarafından değiştirilemez.
- `game_sessions` için client’a doğrudan okuma/yazma izni verilmez.
- `room_completions` için client’a insert/update/delete izni verilmez.
- Skor Edge Function tarafından sunucu saatinden, sunucuda tekrar oynatılan hareketlerden ve sunucunun oda snapshot’ından hesaplanır.
- Aynı oyuncu ve oda için `room_completions` üzerinde tekil kısıt vardır; aynı odayı tekrar oynayarak sınırsız puan alınamaz.

Bu yapı hileyi tamamen imkânsız yapmaz. Kötü niyetli biri geçerli bir yolun hareket dizisini önceden hesaplayabilir veya hesabını paylaşabilir. Ancak telefondan sahte skor, sahte süre veya sahte başarı göndererek veritabanına yazma yolu kapatılmıştır. Daha güçlü hile önleme için ileride rate limit, cihaz/oturum davranış analizi ve gerektiğinde replay imzası eklenebilir.

## Hesap silme

`delete-account` function’ı:

1. Kullanıcının access token’ını doğrular.
2. Kullanıcı adını ister.
3. Mevcut parolayı Supabase Auth ile yeniden doğrular.
4. Sadece doğrulama başarılıysa Auth kullanıcısını siler.

OAuth-only kullanıcılar için parola yeniden doğrulaması henüz desteklenmiyor; bu durumda function hesabı silmez. Hesap silme arayüzü frontend yapılırken açık bir onay ve son uyarı göstermelidir.

## Şu anda yapılmayanlar

- Web sitesi veya mobil oyun arayüzü oluşturulmadı.
- React/Vite/Capacitor projesi oluşturulmadı.
- Gerçek Supabase projesine bu çalışma ortamından migration uygulanmadı.
- Supabase e-posta/SMTP ayarları doğrulanmadı.
- Edge Function’lar canlı projede deploy edilmedi.

Bu nedenle şu an çalışan bir oyun demosu varmış gibi davranılmamalıdır. Önce migration ve function’lar Supabase projesinde uygulanıp doğrulanmalı; sonrasında frontend bu sözleşmeye bağlanabilir.
