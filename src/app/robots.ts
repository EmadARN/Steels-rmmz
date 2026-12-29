import { siteOrigin } from "@/lib/brand";
import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
export default function robots(): MetadataRoute.Robots {
  const base = siteOrigin;
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        ...LOCALES.flatMap((locale) =>
          ["admin", "account", "cart", "rfq", "login", "register", "forgot-password", "reset-password"].map(
            (route) => `/${locale}/${route}`,
          ),
        ),
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
