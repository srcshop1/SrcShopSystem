import Link from "next/link";
import { LegacyPathRedirect } from "@/components/LegacyPathRedirect";

export default function NotFound() {
  return (
    <main className="message-page">
      <LegacyPathRedirect />
      <div className="card message-card center">
        <div style={{ fontSize: 30, marginBottom: 8 }} aria-hidden="true">
          🧭
        </div>
        <h1 style={{ fontSize: 21 }}>Sayfa bulunamadı</h1>
        <p className="muted small" style={{ marginTop: 10 }}>
          Aradığın adres taşınmış veya hiç var olmamış olabilir. Mesaj bağlantıları silinmişse de bu ekranı
          görürsün.
        </p>
        <Link href="/" className="btn btn-primary" style={{ marginTop: 20 }}>
          Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}
