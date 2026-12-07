import type { Metadata } from "next";
import { Suspense } from "react";
import { MessageClient } from "@/components/MessageClient";

export const metadata: Metadata = {
  title: "Mesaj",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default function MessagePage() {
  return (
    <Suspense
      fallback={
        <main className="message-page">
          <div className="card message-card">
            <div className="row" style={{ justifyContent: "center", gap: 10 }}>
              <span className="spinner" />
              <span className="muted small">Yükleniyor…</span>
            </div>
          </div>
        </main>
      }
    >
      <MessageClient />
    </Suspense>
  );
}
