import { siteOrigin } from "@/lib/brand";
import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products, cmsPages } from "@/db/schema";

import { DEFAULT_LOCALE, LOCALES } from "@/i18n/config";
import { storefrontProducts } from "@/lib/storefront-publication";

// Read published products at request time, not from the build machine's database.
export const dynamic = "force-dynamic";
const STATIC_PATHS = ["", "/catalog", "/contact", "/custom-order"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteOrigin;
  const entries: MetadataRoute.Sitemap = [];
  const [about] = await db
    .select({ published: cmsPages.isPublished })
    .from(cmsPages)
    .where(eq(cmsPages.slug, "about"));
  for (const path of about?.published ? [...STATIC_PATHS, "/about"] : STATIC_PATHS) {
    for (const locale of LOCALES) {
      entries.push({
        url: `${base}/${locale}${path}`,
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority: path === "" ? 1 : 0.7,
        alternates: {
          languages: Object.fromEntries(
            LOCALES.map((l) => [l, `${base}/${l}${path}`]).concat([
              ["x-default", `${base}/${DEFAULT_LOCALE}${path}`],
            ]),
          ),
        },
      });
    }
  }
  try {
    const [rows, families] = await Promise.all([
      db
        .select({ slug: products.slug, updatedAt: products.updatedAt })
        .from(products)
        .where(storefrontProducts),
      db
        .selectDistinct({ slug: categories.slug })
        .from(categories)
        .innerJoin(products, and(eq(products.categoryId, categories.id), storefrontProducts))
        .where(eq(categories.isActive, true)),
    ]);
    for (const { slug } of families) {
      const path = `/catalog?${new URLSearchParams({ category: slug })}`;
      const languages = Object.fromEntries(
        LOCALES.map((l) => [l, `${base}/${l}${path}`]).concat([
          ["x-default", `${base}/${DEFAULT_LOCALE}${path}`],
        ]),
      );
      for (const locale of LOCALES)
        entries.push({
          url: `${base}/${locale}${path}`,
          changeFrequency: "weekly",
          priority: 0.7,
          alternates: { languages },
        });
    }
    for (const p of rows) {
      for (const locale of LOCALES) {
        entries.push({
          url: `${base}/${locale}/product/${p.slug}`,
          lastModified: p.updatedAt,
          changeFrequency: "weekly",
          priority: 0.6,
          alternates: {
            languages: Object.fromEntries(
              LOCALES.map((l) => [l, `${base}/${l}/product/${p.slug}`]).concat([
                ["x-default", `${base}/${DEFAULT_LOCALE}/product/${p.slug}`],
              ]),
            ),
          },
        });
      }
    }
  } catch (err) {
    console.error("[sitemap] product query failed", err);
  }
  return entries;
}
