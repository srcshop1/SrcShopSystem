"use client";

import Link from "next/link";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="message-page">
      <div className="card message-card center">
        <div style={{ fontSize: 30, marginBottom: 8 }} aria-hidden="true">
          ⚠️
        </div>
        <h1 style={{ fontSize: 21 }}>Bir şeyler ters gitti</h1>
        <p className="muted small" style={{ marginTop: 10 }}>
          Sayfa yüklenirken beklenmeyen bir hata oluştu. Tekrar deneyebilirsin; sorun sürerse sunucu
          günlüklerine bak.
        </p>
        <div className="row" style={{ justifyContent: "center", marginTop: 20 }}>
          <button type="button" className="btn btn-primary" onClick={reset}>
            Tekrar dene
          </button>
          <Link href="/" className="btn">
            Ana sayfa
          </Link>
        </div>
      </div>
    </main>
  );
}
