"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginAction } from "@/lib/actions";
import type { LoginState } from "@/lib/types";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={pending}>
      {pending ? <span className="spinner" /> : null}
      {pending ? "Kontrol ediliyor…" : "Giriş yap"}
    </button>
  );
}

const initialState: LoginState = null;

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="stack" style={{ gap: 14 }}>
      {state?.error ? (
        <div className="alert alert-error" role="alert">
          <span aria-hidden="true">⚠️</span>
          <span>{state.error}</span>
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
          autoFocus
          required
          maxLength={200}
        />
      </div>

      <SubmitButton />

      <p className="tiny center" style={{ color: "var(--muted-2)", margin: 0 }}>
        Şifre veritabanında scrypt ile özetlenmiş olarak saklanır.
      </p>
    </form>
  );
}
