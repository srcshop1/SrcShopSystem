import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SrcShop · Hesap teslimlerinde güvenli mesaj",
    template: "%s · SrcShop",
  },
  description:
    "Hesap bilgilerini tek kullanımlık, tahmin edilemez bağlantılarla paylaşın. Panelden 50 slota bilgi yükle, link oluştur, teslim et.",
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
