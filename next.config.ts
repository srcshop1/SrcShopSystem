import type { NextConfig } from "next";

/**
 * Site tamamen statik olarak dışa aktarılır (GitHub Pages).
 * GitHub Pages proje adresi /TrapRoom/ altında olduğu için build sırasında
 * NEXT_PUBLIC_BASE_PATH=/TrapRoom verilir. Lokal geliştirmede boş kalır.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
