"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { hasSession, signIn } from "@/lib/api";

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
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
    };
  }, [router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
          disabled={checking || busy}
        />
      </div>

      <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={checking || busy || !password}>
        {checking || busy ? <span className="spinner" /> : null}
        {checking ? "Kontrol ediliyor…" : busy ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>

      <p className="tiny center" style={{ color: "var(--muted-2)", margin: 0 }}>
        Giriş Supabase Auth ile yapılır; şifre veritabanında şifrelenmiş olarak saklanır.
      </p>
    </form>
  );
}
