export function StoreError({ message }: { message: string }) {
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="alert alert-error">
        <span aria-hidden="true">⚠️</span>
        <span>
          <strong>Veritabanı hatası:</strong> {message}
        </span>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 17, marginBottom: 10 }}>Ne yapmalıyım?</h2>
        <ol className="muted small" style={{ paddingLeft: 20, margin: 0, display: "grid", gap: 8 }}>
          <li>
            Supabase panelinde <strong>SQL Editor</strong> aç ve projedeki{" "}
            <code className="mono">supabase/schema.sql</code> dosyasını çalıştır.
          </li>
          <li>
            <code className="mono">.env.local</code> içinde{" "}
            <code className="mono">NEXT_PUBLIC_SUPABASE_URL</code> ve{" "}
            <code className="mono">SUPABASE_SERVICE_ROLE_KEY</code> değerlerinin dolu olduğundan emin ol.
          </li>
          <li>Sunucuyu yeniden başlat, sonra bu sayfayı yenile.</li>
        </ol>
      </div>
    </div>
  );
}
