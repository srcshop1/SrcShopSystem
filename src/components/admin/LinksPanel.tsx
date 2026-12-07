"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAllLinksAction,
  createLinkAction,
  deleteAllLinksAction,
  deleteLinkAction,
} from "@/lib/actions";
import { firstLine } from "@/lib/format";
import type { CreatedLink, LinkView, SlotView } from "@/lib/types";
import { CopyButton } from "@/components/CopyButton";
import { ConfirmDialog } from "./ConfirmDialog";

type Props = {
  slots: SlotView[];
  links: LinkView[];
};

export function LinksPanel({ slots, links }: Props) {
  const router = useRouter();
  const linkedSlots = useMemo(() => new Set(links.map((link) => link.slot_no)), [links]);
  const pendingSlots = useMemo(
    () => slots.filter((slot) => slot.content.trim().length > 0 && !linkedSlots.has(slot.slot_no)),
    [slots, linkedSlots],
  );

  const [singleUse, setSingleUse] = useState(false);
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedLink[] | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LinkView | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "ok" | "error" } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  function notify(message: string, tone: "ok" | "error" = "ok") {
    setToast({ message, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }

  async function handleCreate(slotNo: number) {
    setBusySlot(slotNo);
    setError(null);
    const result = await createLinkAction(slotNo, singleUse);
    setBusySlot(null);

    if (!result.ok) {
      setError(result.error);
      notify(result.error, "error");
      return;
    }

    setCreated([result.data!]);
    router.refresh();
  }

  async function handleCreateAll() {
    setConfirmAll(false);
    setBusyAll(true);
    setError(null);
    const result = await createAllLinksAction(singleUse);
    setBusyAll(false);

    if (!result.ok) {
      setError(result.error);
      notify(result.error, "error");
      return;
    }

    setCreated(result.data ?? []);
    router.refresh();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deleteLinkAction(deleteTarget.id);
    setDeleting(false);

    if (!result.ok) {
      setError(result.error);
      notify(result.error, "error");
      return;
    }

    setDeleteTarget(null);
    notify("Link silindi, slot yeniden kullanılabilir");
    router.refresh();
  }

  async function handleDeleteAll() {
    setDeletingAll(true);
    const result = await deleteAllLinksAction();
    setDeletingAll(false);
    setConfirmDeleteAll(false);

    if (!result.ok) {
      setError(result.error);
      notify(result.error, "error");
      return;
    }

    notify("Tüm linkler silindi");
    router.refresh();
  }

  return (
    <>
      <div className="section-title" style={{ marginBottom: 0 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>Link Oluştur</h1>
          <p className="muted small" style={{ marginTop: 6 }}>
            Dolu slotlardan tahmin edilemez bağlantılar üret. Link oluşturulan slot listede üstü çizili görünür.
          </p>
        </div>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={singleUse}
            onChange={(event) => setSingleUse(event.target.checked)}
          />
          Yeni linkler tek kullanımlık olsun
        </label>
      </div>

      {error ? (
        <div className="alert alert-error">
          <span aria-hidden="true">⚠️</span>
          <span>{error}</span>
        </div>
      ) : null}

      <div className="panel" style={{ padding: 16 }}>
        <div className="section-title">
          <div>
            <h2>Link bekleyen slotlar</h2>
            <span className="count">{pendingSlots.length} slot hazır bekliyor</span>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            disabled={pendingSlots.length < 2 || busyAll}
            onClick={() => setConfirmAll(true)}
          >
            {busyAll ? <span className="spinner" /> : null}
            ⚡ Hepsine link oluştur
          </button>
        </div>

        {pendingSlots.length === 0 ? (
          <div className="empty">
            Link bekleyen slot yok. <br />
            <span className="tiny">Önce “Bilgi Yükle” sayfasından slotları doldur, ya da oluşturduğun linklerden
            birini sil.</span>
          </div>
        ) : (
          <div className="slot-list">
            {pendingSlots.map((slot) => (
              <div
                key={slot.slot_no}
                className="row-between"
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  padding: "10px 12px",
                  background: "rgba(255,255,255,0.02)",
                }}
              >
                <div className="row" style={{ minWidth: 0 }}>
                  <span className="slot-no">{slot.slot_no}</span>
                  <div style={{ minWidth: 0 }}>
                    <div className="small" style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {firstLine(slot.content)}
                    </div>
                    <div className="tiny" style={{ color: "var(--muted-2)" }}>
                      {slot.content.length} karakter · {slot.updatedLabel}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={busySlot === slot.slot_no || busyAll}
                  onClick={() => handleCreate(slot.slot_no)}
                >
                  {busySlot === slot.slot_no ? <span className="spinner" /> : null}
                  {busySlot === slot.slot_no ? "Oluşturuluyor…" : "🔗 Link oluştur"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel" style={{ padding: 16 }}>
        <div className="section-title">
          <div>
            <h2>Oluşturulan linkler</h2>
            <span className="count">{links.length} link</span>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            disabled={links.length === 0}
            onClick={() => setConfirmDeleteAll(true)}
          >
            Tüm linkleri sil
          </button>
        </div>

        {links.length === 0 ? (
          <div className="empty">Henüz link oluşturulmadı.</div>
        ) : (
          <div>
            {links.map((link) => {
              const used = link.max_views !== null && link.views >= link.max_views;
              return (
                <div className="link-item" key={link.id}>
                  <div className="row-between">
                    <div className="row" style={{ gap: 10, minWidth: 0 }}>
                      <span className="slot-no">{link.slot_no}</span>
                      <div style={{ minWidth: 0 }}>
                        <div className="small" style={{ fontWeight: 600 }}>
                          {link.slot_no}. slot
                        </div>
                        <div className="tiny" style={{ color: "var(--muted-2)" }}>
                          {link.createdLabel} · {link.views} görüntüleme
                        </div>
                      </div>
                    </div>
                    <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                      {link.max_views !== null ? (
                        <span className={`badge ${used ? "badge-danger" : "badge-warning"}`}>
                          {used ? "Kullanıldı" : "Tek kullanımlık"}
                        </span>
                      ) : (
                        <span className="badge">Sınırsız</span>
                      )}
                      <span className="badge badge-success">Aktif</span>
                    </div>
                  </div>

                  <div className="link-snippet">{link.content}</div>

                  <div className="link-url">
                    <code title={link.url}>{link.url}</code>
                    <CopyButton value={link.url} />
                    <a
                      className="btn btn-sm btn-ghost"
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Aç ↗
                    </a>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => setDeleteTarget(link)}
                    >
                      Sil
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* link hazır modalı */}
      {created && created.length > 0 ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Link hazır"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 90,
            display: "grid",
            placeItems: "center",
            padding: 20,
            background: "rgba(3, 5, 10, 0.72)",
            backdropFilter: "blur(6px)",
          }}
        >
          <div className="card" style={{ maxWidth: 560, width: "100%", maxHeight: "86vh", overflow: "auto" }}>
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>
              {created.length === 1 ? "Link hazır" : `${created.length} link hazır`}
            </h3>
            <p className="muted small" style={{ marginBottom: 16 }}>
              Aşağıdaki bağlantıyı kopyalayıp teslim edeceğin kişiye gönder.{" "}
              {singleUse ? "Tek kullanımlık: ilk açılıştan sonra kapanır." : ""}
            </p>

            <div className="stack" style={{ gap: 10 }}>
              {created.map((item) => (
                <div
                  key={item.id}
                  style={{
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    padding: 12,
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <span className="tiny muted">{item.slotNo}. slot</span>
                  <div className="link-url">
                    <code>{item.url}</code>
                    <CopyButton value={item.url} />
                  </div>
                </div>
              ))}
            </div>

            <div className="row" style={{ justifyContent: "flex-end", marginTop: 18 }}>
              <button type="button" className="btn btn-primary" onClick={() => setCreated(null)}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmAll}
        title="Hepsine link oluşturulsun mu?"
        description={`${pendingSlots.length} dolu slot için tek seferde link oluşturulacak. Bu slotlar listede üstü çizili olarak işaretlenir.`}
        confirmLabel={singleUse ? "Tek kullanımlık oluştur" : "Oluştur"}
        tone="primary"
        busy={busyAll}
        onConfirm={handleCreateAll}
        onCancel={() => setConfirmAll(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`${deleteTarget?.slot_no ?? ""}. slotun linki silinsin mi?`}
        description="Bağlantı anında geçersiz olur. Slotun üstündeki çizgi kalkar ve yeniden link oluşturabilirsin."
        confirmLabel={deleting ? "Siliniyor…" : "Linki sil"}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={confirmDeleteAll}
        title="Tüm linkler silinsin mi?"
        description="Oluşturulmuş tüm bağlantılar geçersiz hâle gelir ve 50 slotun tamamı yeniden kullanılabilir olur. Slotlardaki metinler silinmez."
        confirmLabel={deletingAll ? "Siliniyor…" : "Evet, tümünü sil"}
        busy={deletingAll}
        onConfirm={handleDeleteAll}
        onCancel={() => setConfirmDeleteAll(false)}
      />

      {toast ? (
        <div className="toast" data-tone={toast.tone === "error" ? "error" : undefined} role="status">
          <span aria-hidden="true">{toast.tone === "error" ? "⚠️" : "✓"}</span>
          {toast.message}
        </div>
      ) : null}
    </>
  );
}
