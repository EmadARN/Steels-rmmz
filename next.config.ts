import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.DOCKER_BUILD === "1" ? "standalone" : undefined,
  images: { qualities: [75, 85] },
  experimental: {
    serverActions: { bodySizeLimit: "11mb" },
    // Enables app/global-not-found.tsx (rendered outside the locale segment when no route matches).
    globalNotFound: true,
  },
  // cacheComponents / partialPrefetching intentionally disabled: they opt into
  // experimental caching semantics that would complicate correctness of
  // authenticated, per-user and quoted-price pages. Revisit with measurement.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source:
          "/:locale(en|fa|zh-CN)/:section(admin|account|cart|rfq|login|register|forgot-password|reset-password)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
