import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong style={{ color: "var(--text)" }}>TrapRoom</strong>
          <div className="tiny" style={{ marginTop: 4 }}>
            © {new Date().getFullYear()} · Hesap teslimleri için güvenli mesaj altyapısı
          </div>
        </div>
        <div className="footer-links">
          <Link href="/nasil-calisir">Nasıl Çalışır</Link>
          <Link href="/guvenlik">Güvenlik</Link>
          <Link href="/sss">SSS</Link>
          <Link href="/iletisim">İletişim</Link>
          <Link href="/admin">Yönetim</Link>
        </div>
      </div>
    </footer>
  );
}
