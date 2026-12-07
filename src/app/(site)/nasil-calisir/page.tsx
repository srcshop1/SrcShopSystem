import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Nasıl Çalışır",
  description: "SrcShop'ta sipariş nasıl verilir, ödeme ve teslimat nasıl işler?",
};

const STEPS = [
  {
    title: "1 · Ürünü seç",
    body: "Kategoriler sayfasından ihtiyacın olan ürünü belirle. Stok ve güncel fiyat için bize yazman yeterli.",
    points: ["Kategoriye göre seçim", "Stok bilgisi anında", "Süre ve paket seçenekleri"],
  },
  {
    title: "2 · Siparişi ver",
    body: "İletişim sayfasından yaz; ürün, süre ve fiyatı netleştiriyoruz. Ödeme yöntemini birlikte belirliyoruz.",
    points: ["Havale/EFT ve dijital yöntemler", "Ödeme öncesi net fiyat", "Sipariş takibi"],
  },
  {
    title: "3 · Teslimatı al",
    body: "Ödeme onaylandıktan sonra hesap bilgileri sana özel bir bağlantıyla gelir. Bağlantıyı yalnızca sen açabilirsin.",
    points: ["Dakikalar içinde teslim", "Sadece sana özel bağlantı", "Teslimat sonrası destek"],
  },
];

export default function HowItWorksPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <span className="badge">
            <span className="badge-dot" /> Sipariş süreci
          </span>
          <h2 style={{ marginTop: 14 }}>Nasıl çalışır?</h2>
          <p>
            SrcShop&apos;ta sepet, üyelik veya form doldurma yok. Tek yaptığın yazmak; gerisini birlikte
            hallediyoruz.
          </p>
        </div>

        <div className="grid-3">
          {STEPS.map((step) => (
            <article className="card" key={step.title}>
              <h3 style={{ fontSize: 17, marginBottom: 10 }}>{step.title}</h3>
              <p className="muted small" style={{ marginBottom: 14 }}>
                {step.body}
              </p>
              <ul className="stack" style={{ gap: 8, paddingLeft: 0, listStyle: "none", margin: 0 }}>
                {step.points.map((point) => (
                  <li key={point} className="tiny muted" style={{ display: "flex", gap: 8 }}>
                    <span style={{ color: "var(--brand-2)" }}>✓</span>
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="card" style={{ marginTop: 26 }}>
          <h3 style={{ fontSize: 17, marginBottom: 10 }}>Teslimat nasıl geliyor?</h3>
          <p className="muted small">
            Ödeme onaylandığında, sipariş ettiğin ürünün bilgileri yalnızca sana özel bir bağlantıya
            yerleştirilir. Bağlantıyı açtığında hesap bilgilerini ve değiştirme notunu görürsün. Bu adres
            arama motorlarına kapalıdır ve başka biriyle paylaşılmaz.
          </p>
          <div className="grid-2" style={{ marginTop: 16 }}>
            <div className="stat">
              <span>Ortalama teslimat</span>
              <strong>5–15 dk</strong>
            </div>
            <div className="stat">
              <span>Destek</span>
              <strong>7/24 yazışma</strong>
            </div>
          </div>
        </div>

        <div className="cta-band" style={{ marginTop: 26 }}>
          <h2>Hazırsan başlayalım</h2>
          <p>Ne aradığını yaz, uygun ürünü ve fiyatı hemen söyleyelim.</p>
          <Link href="/iletisim" className="btn btn-primary btn-lg">
            İletişime geç
          </Link>
        </div>
      </div>
    </section>
  );
}
