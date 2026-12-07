import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SrcShop · Hesap teslimlerinde güvenli mesaj",
    template: "%s · SrcShop",
  },
  description:
    "SrcShop · Dijital hesap ve abonelik mağazası. Bize yaz, ürünü seç; teslimatını dakikalar içinde özel bağlantınla al.",
  robots: { index: true, follow: true },
  applicationName: "SrcShop",
};

export const viewport: Viewport = {
  themeColor: "#06080f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
