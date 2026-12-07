"use client";

import { useCallback, useEffect, useState } from "react";
import { changePassword, fetchNote, saveNote } from "@/lib/api";

type Message = { tone: "ok" | "error"; text: string } | null;

export function SettingsPanel() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [note, setNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteMessage, setNoteMessage] = useState<Message>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<Message>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const value = await fetchNote();
      setNote(value);
      setSavedNote(value);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Ayarlar yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSaveNote() {
    setNoteBusy(true);
    setNoteMessage(null);
    try {
      await saveNote(note);
      setSavedNote(note);
      setNoteMessage({ tone: "ok", text: "Not kaydedildi. Tüm link sayfalarında güncellenir." });
    } catch (err) {
      setNoteMessage({ tone: "error", text: err instanceof Error ? err.message : "Not kaydedilemedi." });
    } finally {
      setNoteBusy(false);
    }
  }

  async function handleChangePassword() {
    setPasswordBusy(true);
    setPasswordMessage(null);

    if (newPassword.length < 6) {
      setPasswordMessage({ tone: "error", text: "Yeni şifre en az 6 karakter olmalı." });
      setPasswordBusy(false);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ tone: "error", text: "Yeni şifreler birbiriyle uyuşmuyor." });
      setPasswordBusy(false);
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordMessage({ tone: "error", text: "Yeni şifre mevcut şifreyle aynı olamaz." });
      setPasswordBusy(false);
      return;
    }

    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage({ tone: "ok", text: "Şifre güncellendi." });
    } catch (err) {
      setPasswordMessage({ tone: "error", text: err instanceof Error ? err.message : "Şifre güncellenemedi." });
    } finally {
      setPasswordBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="panel" style={{ padding: 28 }}>
        <div className="row" style={{ justifyContent: "center", gap: 10 }}>
          <span className="spinner" />
          <span className="muted small">Ayarlar yükleniyor…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div>
        <h1 style={{ fontSize: 28 }}>Ayarlar</h1>
        <p className="muted small" style={{ marginTop: 6 }}>
          Panel şifresi ve link sayfalarında görünen notu buradan yönetebilirsin.
        </p>
      </div>

      {loadError ? (
        <div className="alert alert-error">
          <span aria-hidden="true">⚠️</span>
          <span>
            {loadError}{" "}
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => void load()}>
              Tekrar dene
            </button>
          </span>
        </div>
      ) : null}

      <div className="card">
        <h2 style={{ fontSize: 17, marginBottom: 6 }}>Link notu</h2>
        <p className="muted small" style={{ marginBottom: 14 }}>
          Her link sayfasının altında, mesajın altında görünür. İlk satır başlık olarak kalın gösterilir.
        </p>

        <textarea
          className="textarea"
          style={{ minHeight: 150 }}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={4000}
          aria-label="Link notu"
        />

        <div className="row-between" style={{ marginTop: 12 }}>
          <span className="tiny muted">{note.length} / 4000 karakter</span>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setNote(savedNote)}>
              Geri al
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => void handleSaveNote()}
              disabled={noteBusy || note === savedNote}
            >
              {noteBusy ? <span className="spinner" /> : null}
              {noteBusy ? "Kaydediliyor…" : "Kaydet"}
            </button>
          </div>
        </div>

        {noteMessage ? (
          <div
            className={`alert ${noteMessage.tone === "ok" ? "alert-success" : "alert-error"}`}
            style={{ marginTop: 12 }}
          >
            <span aria-hidden="true">{noteMessage.tone === "ok" ? "✓" : "⚠️"}</span>
            <span>{noteMessage.text}</span>
          </div>
        ) : null}
      </div>

      <div className="card">
        <h2 style={{ fontSize: 17, marginBottom: 6 }}>Panel şifresi</h2>
        <p className="muted small" style={{ marginBottom: 14 }}>
          Şifre Supabase Auth tarafından yönetilir ve veritabanında şifrelenmiş olarak saklanır.
        </p>

        <div className="grid-3" style={{ gap: 12 }}>
          <div className="field">
            <label className="label" htmlFor="current-password">
              Mevcut şifre
            </label>
            <input
              id="current-password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="new-password">
              Yeni şifre
            </label>
            <input
              id="new-password"
              className="input"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="confirm-password">
              Yeni şifre (tekrar)
            </label>
            <input
              id="confirm-password"
              className="input"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>
        </div>

        <div className="row-between" style={{ marginTop: 14 }}>
          <span className="tiny muted">En az 6 karakter.</span>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => void handleChangePassword()}
            disabled={passwordBusy || !currentPassword || !newPassword || !confirmPassword}
          >
            {passwordBusy ? <span className="spinner" /> : null}
            {passwordBusy ? "Güncelleniyor…" : "Şifreyi güncelle"}
          </button>
        </div>

        {passwordMessage ? (
          <div
            className={`alert ${passwordMessage.tone === "ok" ? "alert-success" : "alert-error"}`}
            style={{ marginTop: 12 }}
          >
            <span aria-hidden="true">{passwordMessage.tone === "ok" ? "✓" : "⚠️"}</span>
            <span>{passwordMessage.text}</span>
          </div>
        ) : null}
      </div>

      <div className="card">
        <h2 style={{ fontSize: 17, marginBottom: 8 }}>Bilgi</h2>
        <ul className="small muted" style={{ paddingLeft: 18, margin: 0, display: "grid", gap: 8 }}>
          <li>Site tamamen statik (GitHub Pages); veriler Supabase'de ve RLS ile korunuyor.</li>
          <li>Tablo erişimi yalnızca admin e-postasıyla giriş yapmış oturuma açıktır.</li>
          <li>Linkler 192 bit rastgele token ile üretilir; mesajlar arama motorlarına kapalıdır.</li>
        </ul>
      </div>
    </div>
  );
}
