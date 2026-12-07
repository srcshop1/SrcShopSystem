"use client";

import { useState } from "react";

type Props = {
  value: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  title?: string;
};

export function CopyButton({
  value,
  label = "Kopyala",
  copiedLabel = "Kopyalandı",
  className = "btn btn-sm",
  title,
}: Props) {
  const [state, setState] = useState<"idle" | "done" | "error">("idle");

  async function copy() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const area = document.createElement("textarea");
        area.value = value;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      setState("done");
    } catch {
      setState("error");
    }
    window.setTimeout(() => setState("idle"), 1800);
  }

  return (
    <button type="button" className={className} onClick={copy} title={title}>
      {state === "done" ? `✓ ${copiedLabel}` : state === "error" ? "Kopyalanamadı" : label}
    </button>
  );
}
