"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clearAllSlots, fetchLinks, fetchSlots, saveSlot } from "@/lib/api";
import { firstLine, formatDateTime } from "@/lib/format";
import type { SlotLink, SlotView } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";

export function SlotsPanel() {
  const [slots, setSlots] = useState<SlotView[]>([]);
  const [links, setLinks] = useState<SlotLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  const [saving, setSaving] = useState<number | null>(null);
  const [justSaved, setJustSaved] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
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

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [slotRows, linkRows] = await Promise.all([fetchSlots(), fetchLinks()]);
      const views: SlotView[] = slotRows.map((slot) => ({
        ...slot,
        updatedLabel: formatDateTime(slot.updated_at),
      }));
      setSlots(views);
      setLinks(linkRows);

      const nextDrafts: Record<number, string> = {};
      for (const slot of views) nextDrafts[slot.slot_no] = slot.content;
      setDrafts(nextDrafts);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Veriler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const linkedSlots = useMemo(() => new Set(links.map((link) => link.slot_no)), [links]);
  const linksBySlot = useMemo(() => {
    const map = new Map<number, SlotLink>();
    for (const link of links) map.set(link.slot_no, link);
    return map;
  }, [links]);

  const visibleSlots = useMemo(() => {
    const query = filter.trim().toLocaleLowerCase("tr");
    if (!query) return slots;
    return slots.filter((slot) => {
      const content = drafts[slot.slot_no] ?? slot.content;
      return String(slot.slot_no).includes(query) || content.toLocaleLowerCase("tr").includes(query);
    });
  }, [slots, drafts, filter]);

  const filledCount = slots.filter((slot) => (drafts[slot.slot_no] ?? "").trim().length > 0).length;
  const linkedCount = slots.filter((slot) => linkedSlots.has(slot.slot_no)).length;

  async function handleSave(slotNo: number) {
    if (saving !== null) return;
    setSaving(slotNo);
    setError(null);
    const content = drafts[slotNo] ?? "";

    try {
      const saved = await saveSlot(slotNo, content);
      setSlots((current) =>
        current.map((slot) =>
          slot.slot_no === slotNo
            ? { ...slot, content: saved.content, updated_at: saved.updated_at, updatedLabel: formatDateTime(saved.updated_at) }
            : slot,
        ),
      );
      setDrafts((current) => ({ ...current, [slotNo]: saved.content }));
      setJustSaved(slotNo);
      notify(`${slotNo}. slot kaydedildi`);
      window.setTimeout(() => setJustSaved((value) => (value === slotNo ? null : value)), 2000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Slot kaydedilemedi.";
      setError(message);
      notify(message, "error");
    } finally {
      setSaving(null);
    }
  }

  async function handleClearAll() {
    setClearing(true);
    setError(null);
    try {
      await clearAllSlots();
      const empty: Record<number, string> = {};
      setSlots((current) =>
        current.map((slot) => {
          empty[slot.slot_no] = "";
          return { ...slot, content: "", updatedLabel: "—" };
        }),
      );
      setDrafts(empty);
      setOpenSlot(null);
      setConfirmOpen(false);
      notify("Tüm slotlar temizlendi");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Slotlar temizlenemedi.";
      setError(message);
      notify(message, "error");
    } finally {
      setClearing(false);
    }
  }

  if (loading) {
    return (
      <div className="panel" style={{ padding: 28 }}>
        <div className="row" style={{ justifyContent: "center", gap: 10 }}>
          <span className="spinner" />
          <span className="muted small">Slotlar yükleniyor…</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="section-title" style={{ marginBottom: 0 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>Bilgi Yükle</h1>
          <p className="muted small" style={{ marginTop: 6 }}>
            Slota tıkla, metni yaz ve <strong>Tamam</strong> ile kaydet. Kaydettiğin metin link oluşturmada
            kullanılır.
          </p>
        </div>
        <button type="button" className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
          🗑 Tüm slotları sil
        </button>
      </div>

      {loadError ? (
        <div className="alert alert-error">
          <span aria-hidden="true">⚠️</span>
          <span>
            <strong>Veritabanı hatası:</strong> {loadError}
            <br />
            <button type="button" className="btn btn-sm btn-ghost" style={{ marginTop: 8 }} onClick={() => void load()}>
              Tekrar dene
            </button>
          </span>
        </div>
      ) : null}

      <div className="stat-row">
        <div className="stat">
          <span>Dolu slot</span>
          <strong>
            {filledCount} <span className="tiny muted">/ {slots.length}</span>
          </strong>
        </div>
        <div className="stat">
          <span>Link oluşturulan</span>
          <strong style={{ color: "var(--success)" }}>{linkedCount}</strong>
        </div>
        <div className="stat">
          <span>Boş slot</span>
          <strong>{slots.length - filledCount}</strong>
        </div>
      </div>

      <div className="panel" style={{ padding: 16 }}>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <input
            className="input"
            style={{ maxWidth: 320 }}
            placeholder="Slot ara (numara veya metin)…"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Slot ara"
          />
          <span className="tiny muted">{visibleSlots.length} slot gösteriliyor</span>
        </div>

        {error ? (
          <div className="alert alert-error" style={{ marginBottom: 12 }}>
            <span aria-hidden="true">⚠️</span>
            <span>{error}</span>
          </div>
        ) : null}

        <div className="slot-list">
          {visibleSlots.length === 0 ? (
            <div className="empty">Aramana uyan slot yok.</div>
          ) : (
            visibleSlots.map((slot) => {
              const draft = drafts[slot.slot_no] ?? slot.content;
              const isOpen = openSlot === slot.slot_no;
              const hasContent = draft.trim().length > 0;
              const isLinked = linkedSlots.has(slot.slot_no);
              const dirty = draft !== slot.content;

              return (
                <div className="slot" key={slot.slot_no} data-open={isOpen} data-used={isLinked}>
                  <button
                    type="button"
                    className="slot-head"
                    onClick={() => setOpenSlot(isOpen ? null : slot.slot_no)}
                    aria-expanded={isOpen}
                    aria-controls={`slot-body-${slot.slot_no}`}
                  >
                    <span className="slot-no">{slot.slot_no}</span>

                    <span className="slot-preview">
                      <span className={`title ${isLinked ? "struck" : ""}`}>
                        {hasContent ? firstLine(draft) : `${slot.slot_no}. slot · boş`}
                      </span>
                      <span className="meta">
                        {hasContent ? `${draft.length} karakter · ${slot.updatedLabel}` : "Henüz metin girilmedi"}
                      </span>
                    </span>

                    <span className="slot-meta-right">
                      {isLinked ? (
                        <span className="badge badge-success">Link var</span>
                      ) : hasContent ? (
                        <span className="badge badge-warning">Hazır</span>
                      ) : (
                        <span className="badge">Boş</span>
                      )}
                      <span className="chevron" aria-hidden="true">
                        ▾
                      </span>
                    </span>
                  </button>

                  {isOpen ? (
                    <div className="slot-body" id={`slot-body-${slot.slot_no}`}>
                      <textarea
                        className="textarea"
                        value={draft}
                        onChange={(event) =>
                          setDrafts((current) => ({ ...current, [slot.slot_no]: event.target.value }))
                        }
                        placeholder={"Örn:\nornek.hesap@gmail.com\nSifre12345"}
                        maxLength={8000}
                        spellCheck={false}
                        aria-label={`${slot.slot_no}. slot metni`}
                      />

                      {isLinked && linksBySlot.get(slot.slot_no)?.content !== slot.content ? (
                        <div className="alert alert-warning" style={{ fontSize: 12.5 }}>
                          <span aria-hidden="true">ℹ️</span>
                          <span>
                            Bu slotun linki eski metni gösteriyor. Güncel metni paylaşmak için Link Oluştur
                            sayfasından linki silip yeniden oluştur.
                          </span>
                        </div>
                      ) : null}

                      <div className="slot-toolbar">
                        <span className="slot-hint">
                          {draft.length} / 8000 karakter
                          {isLinked ? " · bu slot için link oluşturuldu" : ""}
                        </span>

                        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                          {isLinked ? (
                            <Link href="/admin/linkler" className="btn btn-sm btn-ghost">
                              Linki gör
                            </Link>
                          ) : null}
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            disabled={saving === slot.slot_no || draft === slot.content}
                            onClick={() => {
                              setDrafts((current) => ({ ...current, [slot.slot_no]: slot.content }));
                              setJustSaved(null);
                            }}
                          >
                            Geri al
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            disabled={saving === slot.slot_no || !hasContent}
                            onClick={() => {
                              setDrafts((current) => ({ ...current, [slot.slot_no]: "" }));
                              setOpenSlot(slot.slot_no);
                            }}
                          >
                            Temizle
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={saving === slot.slot_no || !dirty}
                            onClick={() => void handleSave(slot.slot_no)}
                          >
                            {saving === slot.slot_no ? <span className="spinner" /> : null}
                            {saving === slot.slot_no
                              ? "Kaydediliyor…"
                              : dirty
                                ? "Tamam"
                                : justSaved === slot.slot_no
                                  ? "Kaydedildi ✓"
                                  : "Kayıtlı"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Tüm slotlar silinsin mi?"
        description="50 slotun tamamındaki metinler kalıcı olarak silinir. Oluşturulmuş linkler ve içerikleri etkilenmez."
        confirmLabel={clearing ? "Siliniyor…" : "Evet, tümünü sil"}
        busy={clearing}
        onConfirm={() => void handleClearAll()}
        onCancel={() => setConfirmOpen(false)}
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
