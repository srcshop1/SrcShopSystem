import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Güvenli Alışveriş",
  description: "Teslimat garantisi, değişim koşulları ve kişisel bilgilerin korunması.",
};

const ITEMS = [
  {
    title: "Çalışmazsa değişim",
    text: "Teslim edilen hesap anında çalışmıyorsa aynı gün içinde ücretsiz değişim yapılır.",
  },
  {
    title: "Ödeme öncesi net fiyat",
    text: "Sipariş öncesi tutarı ve süreyi yazılı olarak netleştiriyoruz; sonradan ek ücret çıkmaz.",
  },
  {
    title: "Özel teslimat bağlantısı",
    text: "Hesap bilgilerin herkese açık bir sayfada değil, sadece senin açabileceğin özel bir bağlantıda durur.",
  },
  {
    title: "Arama motorlarına kapalı",
    text: "Teslimat sayfaları Google'da listelenmez; bağlantıyı bilmeyen kimse içeriği göremez.",
  },
  {
    title: "Tek kullanımlık seçeneği",
    text: "İstersen bağlantı yalnızca bir kez açılabilir. İkinci açılışta içerik kapanır.",
  },
  {
    title: "Yazışarak destek",
    text: "Sipariş öncesi ve sonrası aynı kişiyle konuşursun; sorunun takipsiz kalmaz.",
  },
];

export default function SafeShoppingPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <span className="badge">
            <span className="badge-dot" /> Güvenli alışveriş
          </span>
          <h2 style={{ marginTop: 14 }}>Alışverişini güvenle yap</h2>
          <p>
            Dijital ürün alırken en büyük risk, ödeme yaptıktan sonra ortada kalmak. SrcShop&apos;ta bu riski
            baştan kaldırıyoruz.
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
          <h3 style={{ fontSize: 17, marginBottom: 10 }}>Alışveriş öncesi kontrol listesi</h3>
          <ul className="stack small muted" style={{ paddingLeft: 18, margin: 0 }}>
            <li>Ürünün süresini ve neyi kapsadığını sipariş öncesi sor.</li>
            <li>Ödemeyi yalnızca bize ait iletişim adreslerinden onayladıktan sonra yap.</li>
            <li>Teslimat bağlantısını kimseyle paylaşma; bağlantı senin erişimindir.</li>
            <li>Sorun olursa teslimattan sonraki ilk saat içinde yaz, birlikte çözelim.</li>
          </ul>
        </div>

        <div className="cta-band" style={{ marginTop: 26 }}>
          <h2>Bir sorun mu var?</h2>
          <p>Sipariş öncesi veya sonrası, yazman yeterli.</p>
          <Link href="/iletisim" className="btn btn-primary btn-lg">
            İletişime geç
          </Link>
        </div>
      </div>
    </section>
  );
}
