"use client";

import { useEffect } from "react";

/**
 * Repo adı değişince eski bağlantılar 404 veriyordu.
 * GitHub Pages bilinmeyen adreslerde 404.html'i gösterdiği için burada
 * eski alt dizini (/TrapRoom/) yeni alt dizine yönlendiriyoruz.
 */
const LEGACY_PREFIXES = ["/TrapRoom", "/SrcShop"];

export function LegacyPathRedirect() {
  useEffect(() => {
    const base = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");
    if (!base) return;

    const { pathname, search, hash } = window.location;
    if (pathname === base || pathname.startsWith(`${base}/`)) return;

    for (const prefix of LEGACY_PREFIXES) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
        const rest = pathname.slice(prefix.length);
        window.location.replace(`${base}${rest}${search}${hash}`);
        return;
      }
    }
  }, []);

  return null;
}
