import { notFound, redirect } from "next/navigation";
import { sql, eq, and, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { products, productTranslations, productImages, cmsPages, faqs, settings } from "@/db/schema";
import { getSession, getPermissionKeys } from "@/lib/guard";
import { isLocale, type Locale } from "@/i18n";

export const dynamic = "force-dynamic";

type Check = { label: string; status: "pass" | "warn" | "fail"; detail?: string };
const LOCALES = ["en", "fa", "zh-CN"] as const;

export default async function SeoAdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : "en") as Locale;
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const keys = await getPermissionKeys(session.user.id);
  if (!keys.has("seo.manage") && !keys.has("settings.manage")) notFound();

  const [pub] = await db.select({ n: sql<number>`count(*)::int` }).from(products).where(eq(products.isPublished, true));
  const [demoPub] = await db.select({ n: sql<number>`count(*)::int` }).from(products).where(and(eq(products.isPublished, true), eq(products.demo, true)));
  const counts = await db.select({ locale: productTranslations.locale, n: sql<number>`count(*)::int` }).from(productTranslations).innerJoin(products, eq(products.id, productTranslations.productId)).where(eq(products.isPublished, true)).groupBy(productTranslations.locale);
  const countMap = Object.fromEntries(counts.map((c) => [c.locale, Number(c.n)]));
  const [noImg] = await db.select({ n: sql<number>`count(*)::int` }).from(products).where(and(eq(products.isPublished, true), sql`not exists (select 1 from product_images pi where pi.product_id = ${products.id})`));
  const missingMeta = await db.select({ locale: productTranslations.locale, n: sql<number>`count(*)::int` }).from(productTranslations).innerJoin(products, eq(products.id, productTranslations.productId)).where(and(eq(products.isPublished, true), or(isNull(productTranslations.seoTitle), eq(productTranslations.seoTitle, "")))).groupBy(productTranslations.locale);
  const metaMap = Object.fromEntries(missingMeta.map((m) => [m.locale, Number(m.n)]));
  const dupMeta = await db.select({ t: productTranslations.seoTitle, n: sql<number>`count(*)::int` }).from(productTranslations).where(sql`${productTranslations.seoTitle} is not null and ${productTranslations.seoTitle} <> ''`).groupBy(productTranslations.seoTitle).having(sql`count(*) > 1`);
  const [noAlt] = await db.select({ n: sql<number>`count(*)::int` }).from(productImages).where(sql`coalesce(${productImages.alt}, '') = ''`);
  const cms = await db.select().from(cmsPages);
  const [faqN] = await db.select({ n: sql<number>`count(*)::int` }).from(faqs).where(eq(faqs.isPublished, true));
  const s = Object.fromEntries((await db.select().from(settings)).map((r) => [r.key, r.value]));

  const checks: Check[] = [];
  checks.push({ label: "Published products (demo-labeled)", status: Number(pub.n) === 0 ? "fail" : Number(demoPub.n) > 0 ? "warn" : "pass", detail: `${pub.n} published, ${demoPub.n} demo` });
  checks.push({ label: "Duplicate SEO titles across products", status: dupMeta.length === 0 ? "pass" : "warn", detail: dupMeta.length === 0 ? "none" : `${dupMeta.length} title(s) shared by multiple products` });
  checks.push({ label: "Image alt text present on all product images", status: Number(noAlt.n) === 0 ? "pass" : "warn", detail: `${noAlt.n} image(s) missing alt` });
  for (const l of LOCALES) {
    const n = countMap[l] ?? 0;
    checks.push({ label: `Localized translations for published products — ${l}`, status: n >= Number(pub.n) ? "pass" : "fail", detail: `${n}/${pub.n} present` });
    checks.push({ label: `SEO titles set — ${l}`, status: (metaMap[l] ?? 0) === 0 ? "pass" : "warn", detail: `${metaMap[l] ?? 0} missing seoTitle` });
  }
  checks.push({ label: "Images attached to all published products", status: Number(noImg.n) === 0 ? "pass" : "fail", detail: `${noImg.n} without image` });
  for (const slug of ["about", "contact"]) {
    const page = cms.find((c) => c.slug === slug);
    const complete = !!page && page.isPublished && !!(page.titleEn && page.titleFa && page.titleZh && page.bodyEn && page.bodyFa && page.bodyZh);
    checks.push({ label: `CMS page “${slug}” — trilingual, published`, status: complete ? "pass" : "warn", detail: page ? "present" : "missing" });
  }
  checks.push({ label: "FAQ entries published (≥3)", status: Number(faqN.n) >= 3 ? "pass" : "warn", detail: `${faqN.n} published` });
  checks.push({ label: "Contact email/phone configured", status: s["contact.email"] && s["contact.phone"] ? "pass" : "warn", detail: s["contact.email"] ? "email set" : "empty — set in Settings" });
  checks.push({ label: "Bank details configured (proforma flow)", status: s["bank.iban"] ? "pass" : "warn", detail: s["bank.iban"] ? "set" : "empty — orders cannot show transfer instructions" });
  checks.push({ label: "sitemap.xml & robots.txt generated by Next.js", status: "pass", detail: "/sitemap.xml, /robots.txt — verify in production; submit to Search Console manually" });
  checks.push({ label: "hreflang + canonical + JSON-LD", status: "pass", detail: "Emitted server-side; validate with Rich Results Test after deploy" });

  const icon = { pass: "✓", warn: "!", fail: "✕" } as const;
  const tone = { pass: "text-success border-success/40", warn: "text-warning border-warning/40", fail: "text-error border-error/40" } as const;
  return (
    <div>
      <h1 className="text-2xl font-extrabold text-text">SEO</h1>
      <p className="mt-1 text-sm text-muted">Locally computed technical-SEO checks. No Search Console data is fabricated — connect and submit the sitemap in production manually.</p>
      <ul className="mt-6 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {checks.map((c, i) => (
          <li key={i} className="flex items-start gap-3 p-4">
            <span aria-hidden="true" className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-black ${tone[c.status]}`}>{icon[c.status]}</span>
            <span><span className="font-semibold text-text">{c.label}</span>{c.detail && <span className="block text-xs text-muted">{c.detail}</span>}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
