import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/mesaj",
          "/mesaj/",
          "/TrapRoom/admin",
          "/TrapRoom/mesaj",
          "/SrcShop/admin",
          "/SrcShop/mesaj",
        ],
      },
    ],
  };
}
