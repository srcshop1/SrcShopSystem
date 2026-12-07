"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { fetchMessage, type MessageResult } from "@/lib/api";
import { CopyButton } from "@/components/CopyButton";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="message-page">
      <div style={{ width: "100%", maxWidth: 640 }}>
        <div className="row-between" style={{ marginBottom: 16, padding: "0 4px" }}>
          <Link href="/" className="brand" style={{ fontSize: 15 }}>
            <span className="brand-mark" aria-hidden="true">
              T
            </span>
            <span>
              Trap<span className="muted">Room</span>
            </span>
          </Link>
          <span className="badge">
            <span className="badge-dot" /> Özel bağlantı
          </span>
        </div>
        {children}
        <p className="tiny center" style={{ color: "var(--muted-2)", marginTop: 18 }}>
          Bu bağlantı yalnızca sana özeldir. Adresi başkalarıyla paylaşma.
        </p>
      </div>
    </main>
  );
}

function InvalidCard({ title, description }: { title: string; description: string }) {
  return (
    <Shell>
      <div className="card message-card center">
        <div style={{ fontSize: 30, marginBottom: 8 }} aria-hidden="true">
          🔒
        </div>
        <h1 style={{ fontSize: 21 }}>{title}</h1>
        <p className="muted small" style={{ marginTop: 10 }}>
          {description}
        </p>
        <Link href="/" className="btn" style={{ marginTop: 20 }}>
          Ana sayfaya dön
        </Link>
      </div>
    </Shell>
  );
}

export function MessageClient() {
  const params = useSearchParams();
  const token = params.get("t") ?? "";
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<MessageResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setResult({ status: "not_found", content: null, note: null, views: 0, maxViews: null });
      return;
    }

    let active = true;
    fetchMessage(token)
      .then((response) => {
        if (!active) return;
        setResult(response);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Mesaja ulaşılamadı.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <Shell>
        <div className="card message-card">
          <div className="row" style={{ justifyContent: "center", gap: 10 }}>
            <span className="spinner" />
            <span className="muted small">Mesaj yükleniyor…</span>
          </div>
        </div>
      </Shell>
    );
  }

  if (error) {
    return (
      <InvalidCard
        title="Mesaja şu an ulaşılamıyor"
        description={`Sunucu tarafında bir sorun oluştu. Birkaç dakika sonra tekrar dene. (${error})`}
      />
    );
  }

  if (!result || result.status === "not_found") {
    return (
      <InvalidCard
        title="Bağlantı geçersiz"
        description="Bu adres silinmiş, kaldırılmış ya da hiç var olmamış olabilir. Teslimi yapan kişiden yeni bir link iste."
      />
    );
  }

  if (result.status === "used") {
    return (
      <InvalidCard
        title="Bu bağlantı kullanıldı"
        description="Tek kullanımlık bir linkti ve daha önce açıldı. Yeni bir link için teslimi yapan kişiyle iletişime geç."
      />
    );
  }

  if (result.status === "revoked") {
    return (
      <InvalidCard
        title="Bağlantı kaldırıldı"
        description="Bu bağlantı teslimi yapan kişi tarafından iptal edilmiş. Yeni bir link isteyebilirsin."
      />
    );
  }

  const blocks = (result.note ?? "")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);
  const [noteHeading, ...noteParagraphs] = blocks;
  const content = result.content ?? "";

  return (
    <Shell>
      <article className="card message-card">
        <span className="message-label">
          <span aria-hidden="true">✉️</span> Mesaj
        </span>

        <div className="message-box">{content}</div>

        {blocks.length > 0 ? (
          <section className="message-note">
            {noteHeading ? <h2>{noteHeading}</h2> : null}
            {noteParagraphs.map((paragraph, index) => (
              <p key={`${paragraph.slice(0, 12)}-${index}`}>{paragraph}</p>
            ))}
          </section>
        ) : null}

        <div className="message-foot">
          <CopyButton
            value={content}
            label="Mesajı kopyala"
            copiedLabel="Kopyalandı"
            className="btn btn-primary btn-sm"
          />
          <span className="tiny" style={{ color: "var(--muted-2)" }}>
            {result.maxViews !== null
              ? `Tek kullanımlık · ${Math.max(result.maxViews - result.views, 0)} açılış kaldı`
              : "Bağlantı aktif"}
          </span>
        </div>
      </article>
    </Shell>
  );
}
