import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sık Sorulan Sorular",
  description: "Slotlar, linkler, tek kullanımlık teslim ve panel şifresi hakkında merak edilenler.",
};

const GROUPS = [
  {
    heading: "Slotlar",
    items: [
      {
        q: "Kaç slot var?",
        a: "50 slot hazır gelir ve her biri numaralıdır. Slotlar aşağı okuyla açılır; metni yazıp “Tamam”a bastığında bilgi kaydedilir.",
      },
      {
        q: "Tüm slotları tek seferde silebilir miyim?",
        a: "Evet. Bilgi yükle sayfasının üstündeki “Tüm slotları sil” düğmesi her zaman görünür. Onayladığında 50 slotun içeriği birden temizlenir.",
      },
      {
        q: "Slotu düzenledikten sonra oluşturduğum link değişir mi?",
        a: "Hayır. Link oluşturulduğu andaki içeriğin bir kopyasını taşır. Güncel içeriği paylaşmak için yeni bir link oluşturmalısın.",
      },
    ],
  },
  {
    heading: "Linkler",
    items: [
      {
        q: "Linki açan ne görür?",
        a: "Sadece “Mesaj:” başlığı altında o slottaki yazı ve altında hesap bilgilerini değiştirme notu. Panel, diğer slotlar veya başka bir bilgi görünmez.",
      },
      {
        q: "Tek kullanımlık link ne işe yarar?",
        a: "Link ilk açılışta sayacı doldurur, ikinci açılışta içerik gösterilmez. Özellikle hassas teslimlerde önerilir.",
      },
      {
        q: "Link kaç kişi tarafından açıldığını görebilir miyim?",
        a: "Evet, Link oluştur sayfasında her linkin görüntülenme sayısı listelenir.",
      },
      {
        q: "Linki silersem slotun üstündeki çizgi kalkar mı?",
        a: "Kalkar. Slot yeniden düzenlenebilir ve yeni bir link oluşturulabilir hâle gelir.",
      },
    ],
  },
  {
    heading: "Panel",
    items: [
      {
        q: "Panel şifresi nerede tutuluyor?",
        a: "Supabase Auth'ta şifrelenmiş olarak. Ayarlar sayfasından dilediğin zaman değiştirebilirsin; değişiklik anında geçerli olur.",
      },
      {
        q: "Oturumum ne kadar açık kalır?",
        a: "Tarayıcıda Supabase oturumu olarak tutulur; Çıkış yap dediğinde anında silinir. Ortak kullanılan bir cihazda işin bitince çıkış yap.",
      },
      {
        q: "Supabase bağlantısı kurulmazsa ne olur?",
        a: "Bağlantı bilgileri sitenin yapılandırma dosyasında tanımlıdır; Supabase projesi kapalıysa panel Veritabanı hatası gösterir. SQL şeması çalıştırılmamışsa aynı hata görünür.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <section className="section">
      <div className="container container-narrow">
        <div className="section-head">
          <span className="badge">
            <span className="badge-dot" /> SSS
          </span>
          <h2 style={{ marginTop: 14 }}>Sık sorulan sorular</h2>
          <p>Aradığını bulamazsan iletişim sayfasından yazabilirsin.</p>
        </div>

        <div className="stack" style={{ gap: 26 }}>
          {GROUPS.map((group) => (
            <div key={group.heading}>
              <h3 style={{ fontSize: 15, color: "var(--muted)", marginBottom: 10, letterSpacing: "0.06em" }}>
                {group.heading.toUpperCase()}
              </h3>
              {group.items.map((item) => (
                <details className="faq-item" key={item.q}>
                  <summary>{item.q}</summary>
                  <div className="faq-body">{item.a}</div>
                </details>
              ))}
            </div>
          ))}
        </div>

        <div className="cta-band" style={{ marginTop: 32 }}>
          <h2>Başka bir soru mu var?</h2>
          <p>Yaz, kısa sürede dönüş yapalım.</p>
          <Link href="/iletisim" className="btn btn-primary btn-lg">
            İletişim
          </Link>
        </div>
      </div>
    </section>
  );
}
