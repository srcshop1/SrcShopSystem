import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { isAdmin } from "@/lib/auth";
import { isDemoMode } from "@/lib/store";

export const metadata: Metadata = {
  title: "Yönetim girişi",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");
  const demo = isDemoMode();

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
        <p className="sub">Devam etmek için panel şifresini gir. Oturum 8 saat açık kalır.</p>

        <LoginForm />

        {demo ? (
          <div className="alert alert-warning" style={{ marginTop: 18 }}>
            <span aria-hidden="true">🧪</span>
            <span>
              <strong>Demo modu:</strong> Supabase anahtarları tanımlı değil. Veriler yalnızca bu sunucunun
              belleğinde tutulur; yeniden başlatınca silinir.
            </span>
          </div>
        ) : null}

        <div className="center" style={{ marginTop: 20 }}>
          <Link href="/" className="tiny muted">
            ← Siteye dön
          </Link>
        </div>
      </div>
    </div>
  );
}
