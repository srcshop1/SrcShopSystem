"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { hasSession } from "@/lib/api";

/**
 * Statik sitede sunucu tarafı yönlendirme yok; oturum kontrolü tarayıcıda yapılır.
 * Supabase oturumu yoksa /admin/login'e gönderir.
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ready">("loading");

  useEffect(() => {
    let active = true;

    hasSession()
      .then((ok) => {
        if (!active) return;
        if (ok) setState("ready");
        else router.replace("/admin/login");
      })
      .catch(() => {
        if (active) router.replace("/admin/login");
      });

    return () => {
      active = false;
    };
  }, [router]);

  if (state === "loading") {
    return (
      <div className="panel" style={{ padding: 28 }}>
        <div className="row" style={{ justifyContent: "center", gap: 10 }}>
          <span className="spinner" />
          <span className="muted small">Oturum kontrol ediliyor…</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
