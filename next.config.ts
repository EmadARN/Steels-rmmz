import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Enables app/global-not-found.tsx (rendered outside the locale segment when no route matches).
    globalNotFound: true,
  },
  // cacheComponents / partialPrefetching intentionally disabled: they opt into
  // experimental caching semantics that would complicate correctness of
  // authenticated, per-user and quoted-price pages. Revisit with measurement.
  // See docs/architecture/decisions.md (ADR-004).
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
