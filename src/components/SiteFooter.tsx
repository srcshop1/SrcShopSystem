import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong style={{ color: "var(--text)" }}>SrcShop</strong>
          <div className="tiny" style={{ marginTop: 4 }}>
            © {new Date().getFullYear()} · Dijital hesap ve abonelik mağazası
          </div>
        </div>
        <div className="footer-links">
          <Link href="/nasil-calisir">Nasıl Çalışır</Link>
          <Link href="/guvenlik">Güvenli Alışveriş</Link>
          <Link href="/sss">SSS</Link>
          <Link href="/iletisim">İletişim</Link>
        </div>
      </div>
    </footer>
  );
}
