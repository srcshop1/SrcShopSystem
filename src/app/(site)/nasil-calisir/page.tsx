import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Nasıl Çalışır",
  description: "Slot doldur, link oluştur, teslim et. TrapRoom akışının tamamı üç adımda.",
};

const STEPS = [
  {
    title: "1 · Bilgi yükle",
    body: "Panelde 50 slot listelenir. Her slot aşağı okuyla açılır, metni yazıp “Tamam”a bastığında bilgi anında kaydedilir. Slotu istediğin kadar düzenleyebilirsin.",
    points: ["Her slot en fazla 8000 karakter", "Kayıt sonrası slotta özet görünür", "Yanlış yazdıysan tekrar düzenleyebilirsin"],
  },
  {
    title: "2 · Link oluştur",
    body: "Link oluştur ekranında sırası gelen slotları görürsün. Tek düğmeyle o slotun rastgele adresli bağlantısı oluşur ve slot listede üstü çizili olarak işaretlenir.",
    points: ["32 karakterlik tahmin edilemez adres", "İstersen tek kullanımlık", "Linki tek tuşla kopyala"],
  },
  {
    title: "3 · Teslim et",
    body: "Linki alıcıya gönder. Sayfayı açtığında “Mesaj:” başlığı altında yalnızca o slotun içeriğini, altında da hesap değişikliği notunu görür.",
    points: ["Başka slota erişim yok", "Arama motorlarına kapalı sayfa", "Mesajı kopyalama düğmesi"],
  },
];

export default function HowItWorksPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <span className="badge">
            <span className="badge-dot" /> Akış
          </span>
          <h2 style={{ marginTop: 14 }}>Nasıl çalışır?</h2>
          <p>
            TrapRoom’un tek işi var: bir slotta yazan bilgiyi, sadece doğru kişinin açabileceği bir sayfaya
            dönüştürmek.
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
          <h3 style={{ fontSize: 17, marginBottom: 10 }}>Slot işaretleri ne anlama geliyor?</h3>
          <div className="grid-2">
            <div>
              <p className="small muted">
                <strong style={{ color: "var(--text)" }}>Boş</strong> — slotta henüz yazı yok, link oluşturulamaz.
              </p>
              <p className="small muted" style={{ marginTop: 8 }}>
                <strong style={{ color: "var(--text)" }}>Dolu</strong> — metin kaydedildi, link oluşturmaya hazır.
              </p>
            </div>
            <div>
              <p className="small muted">
                <strong className="struck">Üstü çizili</strong> — bu slot için link oluşturuldu. Linki silersen
                işaret kalkar.
              </p>
              <p className="small muted" style={{ marginTop: 8 }}>
                <strong style={{ color: "var(--text)" }}>Tek kullanımlık</strong> — link yalnızca bir kez açılır,
                sonra kapanır.
              </p>
            </div>
          </div>
        </div>

        <div className="cta-band" style={{ marginTop: 26 }}>
          <h2>Panelde hazır 50 slot bekliyor</h2>
          <p>Şifrenle giriş yap, ilk slotu doldur ve linkini oluştur.</p>
          <Link href="/admin" className="btn btn-primary btn-lg">
            Yönetim paneline git
          </Link>
        </div>
      </div>
    </section>
  );
}
