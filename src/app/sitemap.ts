import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

const LOCALES = ["en", "fa", "zh-CN"] as const;
const STATIC_PATHS = ["", "/catalog", "/about", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const entries: MetadataRoute.Sitemap = [];
  for (const path of STATIC_PATHS) {
    for (const locale of LOCALES) {
      entries.push({
        url: `${base}/${locale}${path}`,
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority: path === "" ? 1 : 0.7,
        alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${base}/${l}${path}`]).concat([["x-default", `${base}/en${path}`]])) },
      });
    }
  }
  try {
    const rows = await db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.isPublished, true));
    for (const p of rows) {
      for (const locale of LOCALES) {
        entries.push({
          url: `${base}/${locale}/product/${p.slug}`,
          lastModified: p.updatedAt,
          changeFrequency: "weekly",
          priority: 0.6,
          alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${base}/${l}/product/${p.slug}`]).concat([["x-default", `${base}/en/product/${p.slug}`]])) },
        });
      }
    }
  } catch (err) {
    console.error("[sitemap] product query failed", err);
  }
  return entries;
}
