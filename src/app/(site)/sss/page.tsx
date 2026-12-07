import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sık Sorulan Sorular",
  description: "Sipariş, ödeme, teslimat ve garanti hakkında sık sorulan sorular.",
};

const GROUPS = [
  {
    heading: "Sipariş",
    items: [
      {
        q: "Sipariş nasıl veriyorum?",
        a: "İletişim sayfasından bize yazman yeterli. Hangi ürünü, hangi süreyle istediğini söyle; stok ve fiyatı söyleyelim.",
      },
      {
        q: "Üyelik açmam gerekiyor mu?",
        a: "Hayır. Sipariş için üyelik, sepet veya form yok. Yazışarak ilerliyoruz.",
      },
      {
        q: "Stokta olmayan ürün gelir mi?",
        a: "Aradığın ürün o an yoksa tahmini stok tarihini söylüyoruz. İstersen sıraya alıyoruz.",
      },
    ],
  },
  {
    heading: "Ödeme ve teslimat",
    items: [
      {
        q: "Ödeme yöntemleri neler?",
        a: "Havale/EFT ve popüler dijital ödeme yöntemleri. Sipariş sırasında güncel seçenekleri paylaşıyoruz.",
      },
      {
        q: "Teslimat ne kadar sürer?",
        a: "Ödeme onayından sonra genellikle 5–15 dakika. Yoğun saatlerde süre uzayabilir; sipariş sırasında tahmini süreyi söylüyoruz.",
      },
      {
        q: "Teslimat nasıl geliyor?",
        a: "Hesap bilgileri sana özel bir bağlantıyla gelir. Bağlantıyı açtığında bilgileri ve hesabı nasıl kullanacağını görürsün.",
      },
    ],
  },
  {
    heading: "Garanti ve destek",
    items: [
      {
        q: "Hesap çalışmazsa ne olur?",
        a: "Teslimat anında çalışmayan hesap için ücretsiz değişim yapıyoruz. Teslimattan sonraki ilk saat içinde yazman yeterli.",
      },
      {
        q: "İade mümkün mü?",
        a: "Teslim edilmiş dijital ürünlerde iade yerine değişim uyguluyoruz. Ürün hiç teslim edilmediyse ücretin tamamı iade edilir.",
      },
      {
        q: "Ne kadar sürede yanıt alıyorum?",
        a: "Genellikle dakikalar içinde. Yoğun saatlerde birkaç saat gecikebilir; her mesaja sırayla dönüyoruz.",
      },
      {
        q: "Bilgilerim güvende mi?",
        a: "Teslimat bağlantın yalnızca senin açabileceğin şekilde oluşturulur, arama motorlarına kapalıdır ve başkasıyla paylaşılmaz.",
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
