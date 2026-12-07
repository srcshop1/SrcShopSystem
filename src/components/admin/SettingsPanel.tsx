"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { changePasswordAction, saveLinkNoteAction } from "@/lib/actions";

type Props = {
  initialNote: string;
};

export function SettingsPanel({ initialNote }: Props) {
  const router = useRouter();

  const [note, setNote] = useState(initialNote);
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteMessage, setNoteMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(
    null,
  );

  async function handleSaveNote() {
    setNoteBusy(true);
    setNoteMessage(null);
    const result = await saveLinkNoteAction(note);
    setNoteBusy(false);

    if (!result.ok) {
      setNoteMessage({ tone: "error", text: result.error });
      return;
    }
    setNoteMessage({ tone: "ok", text: "Not kaydedildi. Tüm link sayfalarında güncellenir." });
    router.refresh();
  }

  async function handleChangePassword() {
    setPasswordBusy(true);
    setPasswordMessage(null);
    const result = await changePasswordAction(currentPassword, newPassword, confirmPassword);
    setPasswordBusy(false);

    if (!result.ok) {
      setPasswordMessage({ tone: "error", text: result.error });
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMessage({ tone: "ok", text: "Şifre güncellendi." });
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div>
        <h1 style={{ fontSize: 28 }}>Ayarlar</h1>
        <p className="muted small" style={{ marginTop: 6 }}>
          Panel şifresi ve link sayfalarında görünen notu buradan yönetebilirsin.
        </p>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 17, marginBottom: 6 }}>Link notu</h2>
        <p className="muted small" style={{ marginBottom: 14 }}>
          Her link sayfasının altında, mesajın altında görünür. Başlık olarak ilk satır kalın gösterilir.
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
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setNote(initialNote)}>
              Geri al
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleSaveNote}
              disabled={noteBusy || note === initialNote}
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
          Şifre veritabanında scrypt özeti ile saklanır. Değişiklik anında geçerli olur.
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
            onClick={handleChangePassword}
            disabled={
              passwordBusy || !currentPassword || !newPassword || !confirmPassword
            }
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
          <li>Oturumlar imzalı, httpOnly çerezle yönetilir ve 8 saat sonra dolar.</li>
          <li>10 dakikada 8 hatalı denemeden sonra giriş geçici olarak kilitlenir.</li>
          <li>Linkler 192 bit rastgele adreslerle üretilir; sırayla denenerek bulunamaz.</li>
        </ul>
      </div>
    </div>
  );
}
