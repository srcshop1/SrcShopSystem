import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Teslimat sayfaları arama motorlarına kapalı (yönetim sayfaları ayrıca noindex taşır).
        disallow: [
          "/mesaj",
          "/mesaj/",
          "/SrcShopSystem/mesaj",
          "/TrapRoom/mesaj",
          "/SrcShop/mesaj",
        ],
      },
    ],
  };
}
