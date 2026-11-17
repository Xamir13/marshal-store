import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    // Product/category/banner media can be uploaded locally or provided as
    // external URLs by the store admin, so remote https hosts are allowed.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    // Product detail gallery uses quality 90/95 for the magnifier + viewer.
    qualities: [75, 90, 95],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // NOTE: schema.prisma was migrated (BuyingGuide.slug etc.) and the generated
  // client refreshed; a config touch forces next dev to respawn its worker so
  // the fresh @prisma/client is picked up (externals use Node require cache).
};

export default nextConfig;
