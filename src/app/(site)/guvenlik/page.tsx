import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Güvenlik",
  description: "Slot içerikleri, panel şifresi ve linklerin korunması için uygulanan önlemler.",
};

const ITEMS = [
  {
    title: "Veritabanında düz metin şifre yok",
    text: "Panel girişi Supabase Auth üzerinden yapılır; şifre asla düz metin olarak saklanmaz.",
  },
  {
    title: "Satır düzeyinde güvenlik (RLS)",
    text: "Tablolarda RLS açıktır ve hiçbir anon politikası tanımlı değildir. Public anahtar ile tabloları okumak mümkün değildir.",
  },
  {
    title: "Tarayıcıdaki anahtar veriyi açmaz",
    text: "Sitede yalnızca herkese açık publishable anahtar bulunur. Tablolarda RLS açıktır; bu anahtarla satır okumak mümkün değildir.",
  },
  {
    title: "Tahmin edilemez linkler",
    text: "Her link 24 baytlık kriptografik rastgele veriden üretilir (192 bit). Sıralı deneme ile bulunması pratikte imkânsızdır.",
  },
  {
    title: "noindex + no-referrer",
    text: "Mesaj sayfaları arama motorlarına kapalıdır ve dış bağlantılara referrer bilgisi gönderilmez.",
  },
  {
    title: "Tek yetkili hesap",
    text: "Tablolara yalnızca tr_settings.admin_email ile eşleşen oturum erişebilir. Kayıt (sign-up) kapalıdır; başka hesap açılamaz.",
  },
  {
    title: "Deneme sınırı",
    text: "Aynı IP’den 10 dakikada 8 hatalı şifre denemesinden sonra giriş geçici olarak kapatılır.",
  },
  {
    title: "Tek kullanımlık link",
    text: "Hassas teslimlerde linki tek açılışla sınırlayabilirsin. İkinci açılışta içerik gösterilmez.",
  },
];

export default function SecurityPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <span className="badge">
            <span className="badge-dot" /> Güvenlik
          </span>
          <h2 style={{ marginTop: 14 }}>Hesap bilgileri ciddi bir iştir</h2>
          <p>
            Slotlarda mail adresi ve şifre gibi bilgiler tutulduğu için altyapıyı buna göre kurguladık: en az
            yetki, en az yüzey, en kısa ömür.
          </p>
        </div>

        <div className="grid-2">
          {ITEMS.map((item) => (
            <article className="card" key={item.title}>
              <h3 style={{ fontSize: 16, marginBottom: 8 }}>{item.title}</h3>
              <p className="muted small">{item.text}</p>
            </article>
          ))}
        </div>

        <div className="card" style={{ marginTop: 22 }}>
          <h3 style={{ fontSize: 17, marginBottom: 10 }}>Kendi tarafında yapman gerekenler</h3>
          <ul className="stack small muted" style={{ paddingLeft: 18, margin: 0 }}>
            <li>
              <code className="mono">ADMIN_SESSION_SECRET</code> değerini uzun ve rastgele tut, kimseyle paylaşma.
            </li>
            <li>Supabase → Authentication → Providers → Email: "Allow new users to sign up" kapalı olsun.</li>
            <li>Panel şifresini Ayarlar sayfasından güçlü bir şifreyle değiştir.</li>
            <li>Linkleri yalnızca teslim ettiğin kişiyle paylaş, toplu kanallarda paylaşma.</li>
          </ul>
        </div>

        <div className="cta-band" style={{ marginTop: 26 }}>
          <h2>Bir sorun mu var?</h2>
          <p>Güvenlikle ilgili bir endişen varsa bize ulaş; birlikte bakalım.</p>
          <Link href="/iletisim" className="btn btn-primary btn-lg">
            İletişime geç
          </Link>
        </div>
      </div>
    </section>
  );
}
