import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "İletişim",
  description: "Sipariş, stok ve destek için SrcShop iletişim bilgileri.",
};

export default function ContactPage() {
  const mailto = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent("SrcShop · Sipariş")}`;

  return (
    <section className="section">
      <div className="container container-narrow">
        <div className="section-head">
          <span className="badge">
            <span className="badge-dot" /> İletişim
          </span>
          <h2 style={{ marginTop: 14 }}>Bize ulaş</h2>
          <p>
            Sipariş vermek, stok sormak veya teslimatla ilgili bir sorun için yaz. Genellikle dakikalar içinde
            dönüyoruz.
          </p>
        </div>

        <div className="grid-2">
          <article className="card">
            <div className="feature-icon" aria-hidden="true">
              ✉️
            </div>
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>E-posta</h3>
            <p className="muted small" style={{ marginBottom: 16 }}>
              Ne aradığını ve bütçeni yaz; uygun seçenekleri sıralayalım.
            </p>
            <a className="btn btn-primary" href={mailto}>
              {SITE.contactEmail}
            </a>
          </article>

          <article className="card">
            <div className="feature-icon" aria-hidden="true">
              ⏱️
            </div>
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>Yanıt süresi</h3>
            <p className="muted small" style={{ marginBottom: 16 }}>
              {SITE.responseTime} Yoğun saatlerde birkaç saat gecikebilir.
            </p>
            <Link className="btn" href="/sss">
              Önce SSS&apos;ye bak
            </Link>
          </article>
        </div>

        <div className="card" style={{ marginTop: 22 }}>
          <h3 style={{ fontSize: 16, marginBottom: 10 }}>Yazarken şunları ekle</h3>
          <ul className="stack small muted" style={{ paddingLeft: 18, margin: 0 }}>
            <li>Hangi ürün / kategori ile ilgilendiğin</li>
            <li>İstediğin süre veya paket</li>
            <li>Varsa bütçen</li>
          </ul>
          <p className="tiny" style={{ color: "var(--muted-2)", marginTop: 14 }}>
            Not: Ödeme onayı ve teslimat dışında senden asla şifre veya kart bilgisi istemeyiz.
          </p>
        </div>

        <div className="cta-band" style={{ marginTop: 26 }}>
          <h2>Stoklar güncel</h2>
          <p>Bugün sipariş verirsen çoğu ürün aynı gün teslim edilir.</p>
          <a className="btn btn-primary btn-lg" href={mailto}>
            Sipariş için yaz
          </a>
        </div>
      </div>
    </section>
  );
}
