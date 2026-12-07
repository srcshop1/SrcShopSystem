"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/api";

const ITEMS = [
  { href: "/admin", label: "Bilgi Yükle", icon: "📝" },
  { href: "/admin/linkler", label: "Link Oluştur", icon: "🔗" },
  { href: "/admin/ayarlar", label: "Ayarlar", icon: "⚙️" },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await signOut();
    } finally {
      router.replace("/admin/login");
    }
  }

  return (
    <aside className="admin-side">
      <div>
        <div className="brand" style={{ fontSize: 15 }}>
          <span className="brand-mark" aria-hidden="true">
            T
          </span>
          <span>
            Trap<span className="muted">Room</span>
          </span>
        </div>
        <div className="tiny" style={{ color: "var(--muted-2)", marginTop: 8 }}>
          Yönetim paneli
        </div>
      </div>

      <div className="badge badge-success" style={{ justifyContent: "center" }}>
        <span className="badge-dot" style={{ background: "var(--success)", boxShadow: "none" }} /> Supabase bağlı
      </div>

      <nav className="admin-nav" aria-label="Panel menüsü">
        {ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            data-active={item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)}
          >
            <span className="ico" aria-hidden="true">
              {item.icon}
            </span>
            {item.label}
          </Link>
        ))}
      </nav>

      <hr className="divider" />

      <div className="stack" style={{ gap: 8 }}>
        <Link href="/" className="btn btn-sm btn-ghost btn-block">
          ← Siteye dön
        </Link>
        <button type="button" className="btn btn-sm btn-ghost btn-block" onClick={handleLogout} disabled={busy}>
          {busy ? "Çıkılıyor…" : "Çıkış yap"}
        </button>
      </div>
    </aside>
  );
}
