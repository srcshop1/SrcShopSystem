import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Hesap teslimlerinde güvenli mesaj",
};

const FEATURES = [
  {
    icon: "🔗",
    title: "Tahmin edilemez bağlantılar",
    text: "Her mesaj için 32 karakterlik rastgele bir adres üretilir. Adresi bilmeyen kimse içeriğe ulaşamaz.",
  },
  {
    icon: "🗂️",
    title: "50 hazır slot",
    text: "Hesap bilgilerini numaralı slotlara yaz, düzenle, tek tıkla temizle. Karışıklık yok.",
  },
  {
    icon: "🔒",
    title: "Veritabanı seviyesinde koruma",
    text: "Tablolarda RLS açık: veriler yalnızca admin hesabıyla giriş yapmış oturuma görünür. Anahtar tarayıcıda olsa da veriyi okuyamaz.",
  },
  {
    icon: "🎯",
    title: "Tek kullanımlık seçeneği",
    text: "İstersen linki tek açılışa kilitlersin. İkinci açılışta mesaj otomatik olarak kapanır.",
  },
  {
    icon: "🧾",
    title: "Arama motorlarına kapalı",
    text: "Mesaj sayfaları noindex olarak servis edilir; Google'da listelenmez, önbelleğe alınmaz.",
  },
  {
    icon: "📋",
    title: "Kopyala ve teslim et",
    text: "Oluşturduğun linki tek tuşla kopyala, doğrudan müşterine gönder. Gerisi otomatik.",
  },
];

const STEPS = [
  {
    title: "Mesajı yaz",
    text: "Panelde 1–50 arası slotlardan birini aç, hesap bilgilerini gir ve “Tamam” ile kaydet.",
  },
  {
    title: "Linki oluştur",
    text: "Link oluştur ekranında ilgili slotun karşısındaki düğmeye bas. Slot eşitlenir, link hazır olur.",
  },
  {
    title: "Paylaş",
    text: "Tek kullanımlık linki kopyalayıp alıcıya ilet. Karşı taraf mesajı ve değişiklik notunu görür.",
  },
];

const FAQ = [
  {
    q: "Linke kimler erişebilir?",
    a: "Yalnızca bağlantıyı bilen kişiler. Adresler 192 bit rastgelelikte üretilir, sırayla denenerek bulunamaz. Ayrıca sayfalar arama motorlarına kapalıdır.",
  },
  {
    q: "Mesajı sonradan değiştirebilir miyim?",
    a: "Link oluşturulduğu anda mesajın bir kopyası saklanır; böylece sonradan slotu düzenlesen bile gönderilmiş link değişmez. Yeni bir içerik için yeni bir link oluşturman yeterli.",
  },
  {
    q: "Slotların üstü neden çiziliyor?",
    a: "Üstü çizili slot, o slot için link oluşturulduğunu gösterir. Linki silersen işaret kalkar ve slotu yeniden kullanabilirsin.",
  },
  {
    q: "Şifrem nerede saklanıyor?",
    a: "Panel girişi Supabase Auth ile yapılır; şifre veritabanında şifrelenmiş olarak saklanır. Oturum yalnızca admin e-postasına bağlıdır ve tablo erişimi RLS ile bu oturumla sınırlıdır.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge">
              <span className="badge-dot" /> Güvenli teslim altyapısı
            </span>
            <h1>
              Hesap bilgilerini <span className="gradient-text">tek linkle</span>, güvenle paylaş.
            </h1>
            <p className="lead">
              Slotlara yazdığın bilgileri tahmin edilemez bağlantılara dönüştür. Alıcı, açtığı sayfada yalnızca
              kendisine bırakılan mesajı görür — başka hiçbir şeye erişemez.
            </p>
            <div className="hero-actions">
              <Link href="/nasil-calisir" className="btn btn-primary btn-lg">
                Nasıl çalışır?
              </Link>
              <Link href="/guvenlik" className="btn btn-lg">
                Güvenlik yaklaşımı
              </Link>
            </div>
            <div className="hero-meta">
              <div>
                <strong>50</strong>
                <span>hazır slot</span>
              </div>
              <div>
                <strong>192 bit</strong>
                <span>rastgele link</span>
              </div>
              <div>
                <strong>noindex</strong>
                <span>arama motorlarına kapalı</span>
              </div>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="mock-window">
              <div className="mock-bar">
                <span className="mock-dot" />
                <span className="mock-dot" />
                <span className="mock-dot" />
                <span className="tiny muted" style={{ marginLeft: 8 }}>
                  traproom / mesaj
                </span>
              </div>
              <div className="mock-body">
                <div className="mock-line w-45" />
                <div className="mock-message">
                  {"Mesaj:\nornek.hesap@gmail.com\n••••••••••"}
                </div>
                <div className="mock-line w-90" />
                <div className="mock-line w-70" />
                <div className="mock-line w-45" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="ozellikler">
        <div className="container">
          <div className="section-head">
            <h2>Bir teslim için ihtiyacın olan her şey</h2>
            <p>Gereksiz özellik yok. Sadece yaz, linke dönüştür, gönder.</p>
          </div>
          <div className="grid-3">
            {FEATURES.map((feature) => (
              <article className="card feature" key={feature.title}>
                <div className="feature-icon" aria-hidden="true">
                  {feature.icon}
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="adimlar">
        <div className="container">
          <div className="section-head">
            <h2>Üç adımda teslim</h2>
            <p>Panelde geçirdiğin süre dakikalar değil, saniyeler.</p>
          </div>
          <div className="grid-3">
            {STEPS.map((step, index) => (
              <article className="card step" key={step.title}>
                <span className="step-no">{index + 1}</span>
                <h3 style={{ fontSize: 17, marginBottom: 8 }}>{step.title}</h3>
                <p className="muted small" style={{ lineHeight: 1.65 }}>
                  {step.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container container-narrow">
          <div className="section-head">
            <h2>Sık sorulanlar</h2>
            <p>Detayların hepsi <Link href="/sss" style={{ color: "var(--brand-2)" }}>SSS</Link> sayfasında.</p>
          </div>
          {FAQ.map((item) => (
            <details className="faq-item" key={item.q}>
              <summary>{item.q}</summary>
              <div className="faq-body">{item.a}</div>
            </details>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <span className="badge">
              <span className="badge-dot" /> Panel hazır
            </span>
            <h2 style={{ marginTop: 14 }}>Teslimata başlamak için panele gir</h2>
            <p>Şifreni gir, 50 slottan birini doldur ve linkini oluştur. Geri kalanı biz hallederiz.</p>
            <Link href="/admin" className="btn btn-primary btn-lg">
              Yönetim paneline git
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
