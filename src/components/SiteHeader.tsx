"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Ana Sayfa" },
  { href: "/nasil-calisir", label: "Nasıl Çalışır" },
  { href: "/guvenlik", label: "Güvenli Alışveriş" },
  { href: "/sss", label: "SSS" },
  { href: "/iletisim", label: "İletişim" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="brand" aria-label="SrcShop ana sayfa">
          <span className="brand-mark" aria-hidden="true">
            S
          </span>
          <span>
            Src<span className="muted">Shop</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Site menüsü">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              data-active={item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="nav-actions">
          <Link href="/iletisim" className="btn btn-primary btn-sm">
            Sipariş ver
          </Link>
        </div>
      </div>
    </header>
  );
}
