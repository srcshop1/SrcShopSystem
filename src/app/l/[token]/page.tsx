import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";
import { getLinkByToken, getLinkNote, incrementLinkViews } from "@/lib/store";
import type { SlotLink } from "@/lib/types";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  void token;
  return {
    title: "Mesaj",
    robots: { index: false, follow: false, nocache: true },
    referrer: "no-referrer",
  };
}

function MessageShell({ children }: { children: React.ReactNode }) {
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
    <MessageShell>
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
    </MessageShell>
  );
}

export default async function MessagePage({ params }: PageProps) {
  const { token } = await params;

  let link: SlotLink | null = null;
  let note = "";
  let failed = false;

  try {
    link = await getLinkByToken(token);
    note = await getLinkNote();
  } catch {
    failed = true;
  }

  if (failed) {
    return (
      <InvalidCard
        title="Mesaja şu an ulaşılamıyor"
        description="Sunucu tarafında bir sorun oluştu. Birkaç dakika sonra tekrar dene."
      />
    );
  }

  if (!link) {
    return (
      <InvalidCard
        title="Bağlantı geçersiz"
        description="Bu adres silinmiş, kaldırılmış ya da hiç var olmamış olabilir. Teslimi yapan kişiden yeni bir link iste."
      />
    );
  }

  if (link.max_views !== null && link.views >= link.max_views) {
    return (
      <InvalidCard
        title="Bu bağlantı kullanıldı"
        description="Tek kullanımlık bir linkti ve daha önce açıldı. Yeni bir link için teslimi yapan kişiyle iletişime geç."
      />
    );
  }

  try {
    await incrementLinkViews(link.id, link.views);
  } catch {
    // sayaç güncellenemese bile mesajı göster
  }

  const blocks = note
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);
  const [noteHeading, ...noteParagraphs] = blocks;

  return (
    <MessageShell>
      <article className="card message-card">
        <span className="message-label">
          <span aria-hidden="true">✉️</span> Mesaj
        </span>

        <div className="message-box">{link.content}</div>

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
            value={link.content}
            label="Mesajı kopyala"
            copiedLabel="Kopyalandı"
            className="btn btn-primary btn-sm"
          />
          <span className="tiny" style={{ color: "var(--muted-2)" }}>
            {link.max_views !== null
              ? `Tek kullanımlık · ${Math.max(link.max_views - link.views, 0)} açılış kaldı`
              : "Bağlantı aktif"}
          </span>
        </div>
      </article>
    </MessageShell>
  );
}
