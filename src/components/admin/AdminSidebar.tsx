"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { logoutAction } from "@/lib/actions";

const ITEMS = [
  { href: "/admin", label: "Bilgi Yükle", icon: "📝" },
  { href: "/admin/linkler", label: "Link Oluştur", icon: "🔗" },
  { href: "/admin/ayarlar", label: "Ayarlar", icon: "⚙️" },
];

function LogoutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-sm btn-ghost btn-block" disabled={pending}>
      {pending ? "Çıkılıyor…" : "Çıkış yap"}
    </button>
  );
}

export function AdminSidebar({ demo }: { demo: boolean }) {
  const pathname = usePathname();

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

      {demo ? (
        <div className="badge badge-warning" style={{ justifyContent: "center" }}>
          Demo modu
        </div>
      ) : (
        <div className="badge badge-success" style={{ justifyContent: "center" }}>
          <span className="badge-dot" style={{ background: "var(--success)", boxShadow: "none" }} /> Supabase bağlı
        </div>
      )}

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
        <form action={logoutAction}>
          <LogoutButton />
        </form>
      </div>
    </aside>
  );
}
