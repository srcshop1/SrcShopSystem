import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { requireAdmin } from "@/lib/auth";
import { isDemoMode } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const demo = isDemoMode();

  return (
    <div className="container admin-shell">
      <AdminSidebar demo={demo} />
      <div className="admin-body">
        {demo ? (
          <div className="demo-banner">
            <span aria-hidden="true">🧪</span>
            <span>
              <strong>Demo modu:</strong> Supabase anahtarları yok, veriler yalnızca sunucu belleğinde tutuluyor.
              Kalıcı kullanım için <code className="mono">.env.local</code> dosyasına Supabase bağlantısını ekle.
            </span>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
