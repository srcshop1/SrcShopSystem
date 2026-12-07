"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { hasSession, signIn } from "@/lib/api";

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    // Oturum kontrolü takılırsa formu kilitlemesin: 3 sn sonra yine de göster.
    const timer = window.setTimeout(() => {
      if (active) setChecking(false);
    }, 3000);

    hasSession()
      .then((ok) => {
        if (!active) return;
        if (ok) router.replace("/admin");
        else setChecking(false);
      })
      .catch(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(password);
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Giriş yapılamadı.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="stack" style={{ gap: 14 }}>
      {error ? (
        <div className="alert alert-error" role="alert">
          <span aria-hidden="true">⚠️</span>
          <span>{error}</span>
        </div>
      ) : null}

      <div className="field">
        <label className="label" htmlFor="password">
          Panel şifresi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          placeholder="••••••••••"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          maxLength={200}
          disabled={busy}
          autoFocus
        />
      </div>

      <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy || !password}>
        {busy ? <span className="spinner" /> : null}
        {busy ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>

      <p className="tiny center" style={{ color: "var(--muted-2)", margin: 0 }}>
        Şifre veritabanında şifrelenmiş olarak saklanır.
      </p>
    </form>
  );
}
