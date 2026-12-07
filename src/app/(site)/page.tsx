import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Dijital hesap mağazası",
};

const CATEGORIES = [
  {
    icon: "🎬",
    name: "Video & Müzik",
    text: "Dizi, film ve müzik platformları için hazır hesaplar. Kişisel kullanıma uygun, hızlı teslim.",
    tag: "Stokta",
  },
  {
    icon: "🎮",
    name: "Oyun",
    text: "Oyun hesapları ve oyun içi paketler. Teslimattan sonra çalışma garantisi ile.",
    tag: "Stokta",
  },
  {
    icon: "📱",
    name: "Sosyal Medya",
    text: "Sosyal medya hesapları, doğrulama ve büyüme paketleri. İhtiyacına göre seçenekler.",
    tag: "Stokta",
  },
  {
    icon: "🤖",
    name: "Yapay Zekâ",
    text: "Yapay zekâ araçları için erişim ve hazır hesaplar. Kurulum desteği dahil.",
    tag: "Stokta",
  },
];

const ADVANTAGES = [
  {
    icon: "⚡",
    title: "Hızlı teslimat",
    text: "Sipariş onaylandıktan sonra bilgiler genellikle birkaç dakika içinde sana ulaşır.",
  },
  {
    icon: "🛡️",
    title: "Teslimat garantisi",
    text: "Hesap çalışmazsa aynı gün içinde ücretsiz değişim yapılır. Boşuna para vermezsin.",
  },
  {
    icon: "💬",
    title: "Gerçek destek",
    text: "Her adımda yazışarak ilerliyoruz. Takıldığın yerde bize ulaşman yeterli.",
  },
  {
    icon: "🔒",
    title: "Gizlilik",
    text: "Sipariş bilgilerin yalnızca sana özel bir bağlantıyla paylaşılır, başkası göremez.",
  },
];

const STEPS = [
  {
    title: "Ürünü seç",
    text: "Kategorilerden ihtiyacın olan ürünü belirle ve stok durumunu sor.",
  },
  {
    title: "Siparişi ver",
    text: "İletişim sayfasından bize yaz; ödeme yöntemini ve detayları birlikte netleştirelim.",
  },
  {
    title: "Teslimatı al",
    text: "Ödeme onaylandıktan sonra hesap bilgileri sana özel bağlantıyla teslim edilir.",
  },
];

const FAQ = [
  {
    q: "Teslimat ne kadar sürer?",
    a: "Ödeme onayından sonra genellikle 5–15 dakika içinde. Yoğun saatlerde bu süre biraz uzayabilir; sipariş sırasında sana tahmini süreyi söylüyoruz.",
  },
  {
    q: "Hesap çalışmazsa ne olur?",
    a: "Teslimat anında çalışmayan bir hesap gelirse ücretsiz değişim yapıyoruz. Bunun için teslimattan sonraki ilk saat içinde bize yazman yeterli.",
  },
  {
    q: "Ödemeyi nasıl yapıyorum?",
    a: "Sipariş öncesi bize yazdığında güncel ödeme yöntemlerini ve tutarı paylaşıyoruz. Havale/EFT ve popüler dijital yöntemler kullanılıyor.",
  },
  {
    q: "Bilgilerim kimseyle paylaşılır mı?",
    a: "Hayır. Hesap bilgileri yalnızca senin açabileceğin özel bir bağlantıda durur; arama motorlarına kapalıdır ve başkasına gönderilmez.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge">
              <span className="badge-dot" /> Dijital hesap mağazası
            </span>
            <h1>
              İhtiyacın olan hesap, <span className="gradient-text">tek mesajla</span> elinde.
            </h1>
            <p className="lead">
              SrcShop&apos;ta dijital hesap ve abonelikleri tek tek uğraşmadan alırsın. Siparişini ver, ödemeni
              yap; teslimat sana özel bir bağlantıyla, dakikalar içinde gelir.
            </p>
            <div className="hero-actions">
              <Link href="#urunler" className="btn btn-primary btn-lg">
                Ürünlere göz at
              </Link>
              <Link href="/nasil-calisir" className="btn btn-lg">
                Nasıl çalışır?
              </Link>
            </div>
            <div className="hero-meta">
              <div>
                <strong>~10 dk</strong>
                <span>ortalama teslimat</span>
              </div>
              <div>
                <strong>7/24</strong>
                <span>destek</span>
              </div>
              <div>
                <strong>Garantili</strong>
                <span>çalışma / değişim</span>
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
                  srcshop / sipariş
                </span>
              </div>
              <div className="mock-body">
                <div className="row-between">
                  <span className="small" style={{ fontWeight: 700 }}>
                    Sipariş #1042
                  </span>
                  <span className="badge badge-success">Hazır</span>
                </div>
                <div className="mock-line w-70" />
                <div className="mock-line w-90" />
                <div
                  className="mock-message"
                  style={{ fontFamily: "var(--font)", fontSize: 13 }}
                >
                  <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                    <span className="tiny muted">Ürün</span>
                    <span className="small">Video &amp; Müzik · 12 ay</span>
                  </div>
                  <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                    <span className="tiny muted">Teslimat</span>
                    <span className="small">Özel bağlantı</span>
                  </div>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <span className="tiny muted">Durum</span>
                    <span className="small" style={{ color: "var(--success)" }}>
                      Teslim edildi
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="urunler">
        <div className="container">
          <div className="section-head">
            <h2>Kategoriler</h2>
            <p>Aradığın ürünü seç, stok ve fiyat için bize yaz. Her sipariş ayrı ayrı ilgilenilir.</p>
          </div>
          <div className="grid-3">
            {CATEGORIES.map((category) => (
              <article className="card feature" key={category.name}>
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <div className="feature-icon" aria-hidden="true" style={{ marginBottom: 0 }}>
                    {category.icon}
                  </div>
                  <span className="badge badge-success">{category.tag}</span>
                </div>
                <h3 style={{ marginTop: 14 }}>{category.name}</h3>
                <p>{category.text}</p>
                <Link
                  href="/iletisim"
                  className="btn btn-sm btn-ghost"
                  style={{ marginTop: 14 }}
                >
                  Bilgi al →
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="neden">
        <div className="container">
          <div className="section-head">
            <h2>Neden SrcShop?</h2>
            <p>Ucuza değil, sorunsuz almaya odaklanıyoruz.</p>
          </div>
          <div className="grid-2">
            {ADVANTAGES.map((item) => (
              <article className="card" key={item.title}>
                <div className="row" style={{ gap: 12, alignItems: "flex-start" }}>
                  <div className="feature-icon" aria-hidden="true" style={{ marginBottom: 0, flex: "0 0 auto" }}>
                    {item.icon}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 16, marginBottom: 6 }}>{item.title}</h3>
                    <p className="muted small">{item.text}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="adimlar">
        <div className="container">
          <div className="section-head">
            <h2>Üç adımda sipariş</h2>
            <p>Karmaşık sepet yok. Yaz, anlaş, teslimatı al.</p>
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
            <p>
              Detayların hepsi{" "}
              <Link href="/sss" style={{ color: "var(--brand-2)" }}>
                SSS
              </Link>{" "}
              sayfasında.
            </p>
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
              <span className="badge-dot" /> Stoklar güncel
            </span>
            <h2 style={{ marginTop: 14 }}>Sipariş için bize yaz</h2>
            <p>Ne aradığını söyle, uygun ürünü ve fiyatı birlikte netleştirelim. Yanıt süresi genellikle dakikalar.</p>
            <Link href="/iletisim" className="btn btn-primary btn-lg">
              İletişime geç
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
