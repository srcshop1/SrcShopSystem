import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "İletişim",
  description: "Teslim, link veya panel hakkında sorular için iletişim bilgileri.",
};

export default function ContactPage() {
  const mailto = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent("TrapRoom · Destek")}`;

  return (
    <section className="section">
      <div className="container container-narrow">
        <div className="section-head">
          <span className="badge">
            <span className="badge-dot" /> İletişim
          </span>
          <h2 style={{ marginTop: 14 }}>Bize ulaş</h2>
          <p>Link oluşturamıyorsan, panel açılmıyorsa veya bir teslimde sorun varsa haber ver.</p>
        </div>

        <div className="grid-2">
          <article className="card">
            <div className="feature-icon" aria-hidden="true">
              ✉️
            </div>
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>E-posta</h3>
            <p className="muted small" style={{ marginBottom: 16 }}>
              En hızlı yol. Sorunu ve mümkünse linkin son 6 karakterini yaz.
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
              {SITE.responseTime} Yoğun günlerde birkaç saat gecikebilir.
            </p>
            <Link className="btn" href="/sss">
              Önce SSS’ye bak
            </Link>
          </article>
        </div>

        <div className="card" style={{ marginTop: 22 }}>
          <h3 style={{ fontSize: 16, marginBottom: 10 }}>Mesajında şunlar olsun</h3>
          <ul className="stack small muted" style={{ paddingLeft: 18, margin: 0 }}>
            <li>Hangi slot veya hangi link ile ilgili olduğu</li>
            <li>Ne yaptığın ve ne beklediğin</li>
            <li>Varsa ekran görüntüsü (kişisel bilgileri kapatmayı unutma)</li>
          </ul>
          <p className="tiny" style={{ color: "var(--muted-2)", marginTop: 14 }}>
            Not: Şifreni veya slot içeriğini asla e-posta ile paylaşmayız, paylaşmanı da istemeyiz.
          </p>
        </div>
      </div>
    </section>
  );
}
