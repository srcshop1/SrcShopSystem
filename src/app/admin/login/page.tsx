import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "Yönetim girişi",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            T
          </span>
          <span>
            Trap<span className="muted">Room</span>
          </span>
        </div>

        <h1>Yönetim girişi</h1>
        <p className="sub">Devam etmek için panel şifresini gir.</p>

        <LoginForm />

        <div className="center" style={{ marginTop: 20 }}>
          <Link href="/" className="tiny muted">
            ← Siteye dön
          </Link>
        </div>
      </div>
    </div>
  );
}
