import { notFound, redirect } from "next/navigation";
import { sql, eq, and, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { products, productTranslations, productImages, cmsPages, faqs, settings } from "@/db/schema";
import { getSession, getPermissionKeys } from "@/lib/guard";
import { DEFAULT_LOCALE, getDict, isLocale, LOCALES, type Locale } from "@/i18n";

export const dynamic = "force-dynamic";

type Check = { label: string; status: "pass" | "warn" | "fail"; detail?: string };

export default async function SeoAdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : DEFAULT_LOCALE) as Locale;
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const keys = await getPermissionKeys(session.user.id);
  if (!keys.has("seo.manage") && !keys.has("settings.manage")) notFound();

  const [pub] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.isPublished, true));
  const [demoPub] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .where(and(eq(products.isPublished, true), eq(products.demo, true)));
  const counts = await db
    .select({ locale: productTranslations.locale, n: sql<number>`count(*)::int` })
    .from(productTranslations)
    .innerJoin(products, eq(products.id, productTranslations.productId))
    .where(eq(products.isPublished, true))
    .groupBy(productTranslations.locale);
  const countMap = Object.fromEntries(counts.map((c) => [c.locale, Number(c.n)]));
  const [noImg] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .where(
      and(
        eq(products.isPublished, true),
        sql`not exists (select 1 from product_images pi where pi.product_id = ${products.id})`,
      ),
    );
  const missingMeta = await db
    .select({ locale: productTranslations.locale, n: sql<number>`count(*)::int` })
    .from(productTranslations)
    .innerJoin(products, eq(products.id, productTranslations.productId))
    .where(
      and(
        eq(products.isPublished, true),
        or(isNull(productTranslations.seoTitle), eq(productTranslations.seoTitle, "")),
      ),
    )
    .groupBy(productTranslations.locale);
  const metaMap = Object.fromEntries(missingMeta.map((m) => [m.locale, Number(m.n)]));
  const dupMeta = await db
    .select({ t: productTranslations.seoTitle, n: sql<number>`count(*)::int` })
    .from(productTranslations)
    .where(sql`${productTranslations.seoTitle} is not null and ${productTranslations.seoTitle} <> ''`)
    .groupBy(productTranslations.seoTitle)
    .having(sql`count(*) > 1`);
  const [noAlt] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(productImages)
    .where(sql`coalesce(${productImages.alt}, '') = ''`);
  const cms = await db.select().from(cmsPages);
  const [faqN] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(faqs)
    .where(eq(faqs.isPublished, true));
  const s = Object.fromEntries((await db.select().from(settings)).map((r) => [r.key, r.value]));

  const t = getDict(locale);
  const label = (en: string, fa: string, zh: string) => ({ en, fa, "zh-CN": zh })[locale];
  const number = new Intl.NumberFormat(locale);
  const checks: Check[] = [];
  function check(name: string, status: Check["status"], count?: number) {
    checks.push({ label: name, status, detail: count === undefined ? undefined : number.format(count) });
  }
  const live = Number(pub.n) - Number(demoPub.n);
  check(
    label("Verified published products", "محصولات واقعی منتشرشده", "已发布的已核实产品"),
    live > 0 ? "pass" : "fail",
    live,
  );
  check(t.prod.pending_verification, Number(demoPub.n) ? "warn" : "pass", Number(demoPub.n));
  check(
    label("Duplicate SEO titles", "عنوان‌های تکراری سئو", "重复的 SEO 标题"),
    dupMeta.length ? "warn" : "pass",
    dupMeta.length,
  );
  check(
    label("Images missing alt text", "تصاویر بدون متن جایگزین", "缺少替代文本的图片"),
    Number(noAlt.n) ? "warn" : "pass",
    Number(noAlt.n),
  );
  for (const language of LOCALES) {
    const count = countMap[language] ?? 0;
    const missing = metaMap[language] ?? 0;
    const native = { en: "English", fa: "فارسی", "zh-CN": "中文" }[language];
    check(
      label("Product translations", "ترجمه‌های محصول", "产品翻译") + " · " + native,
      count === Number(pub.n) ? "pass" : "fail",
      count,
    );
    check(
      label("Missing SEO titles", "عنوان‌های سئوی ثبت‌نشده", "缺少 SEO 标题") + " · " + native,
      missing ? "warn" : "pass",
      missing,
    );
  }
  check(
    label("Published products without images", "محصولات منتشرشده بدون تصویر", "缺少图片的已发布产品"),
    Number(noImg.n) ? "fail" : "pass",
    Number(noImg.n),
  );
  for (const slug of ["about", "contact"] as const) {
    const page = cms.find((c) => c.slug === slug);
    const complete =
      page?.isPublished &&
      page.titleEn &&
      page.titleFa &&
      page.titleZh &&
      page.bodyEn &&
      page.bodyFa &&
      page.bodyZh;
    check(t.nav[slug], complete ? "pass" : "warn");
  }
  check(t.faq.title, Number(faqN.n) ? "pass" : "warn", Number(faqN.n));
  check(t.cart.email + " / " + t.cart.phone, s["contact.email"] && s["contact.phone"] ? "pass" : "warn");
  check(t.admin.bank, s["bank.iban"] ? "pass" : "warn");
  const intro = label(
    "Local content checks. Verify canonical links, hreflang and structured data on the live site and submit /sitemap.xml in Search Console.",
    "این گزارش از داده‌های محلی تهیه شده است. نشانی‌های اصلی، پیوندهای زبان و داده‌های ساختاریافته را روی سایت نهایی بررسی و نقشهٔ سایت را در سرچ کنسول ثبت کنید.",
    "此处仅检查本地内容。上线后请验证规范链接、语言链接和结构化数据，并在 Search Console 提交 /sitemap.xml。",
  );

  const icon = { pass: "✓", warn: "!", fail: "✕" } as const;
  const tone = {
    pass: "text-success border-success/40",
    warn: "text-warning border-warning/40",
    fail: "text-error border-error/40",
  } as const;
  return (
    <div>
      <h1 className="text-2xl font-extrabold text-text">SEO</h1>
      <p className="mt-1 text-sm text-muted">{intro}</p>
      <ul className="mt-6 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {checks.map((c, i) => (
          <li key={i} className="flex items-start gap-3 p-4">
            <span
              aria-label={
                {
                  pass: label("Passed", "تأیید", "通过"),
                  warn: label("Review", "نیاز به بررسی", "需检查"),
                  fail: label("Failed", "خطا", "未通过"),
                }[c.status]
              }
              role="img"
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-black ${tone[c.status]}`}
            >
              {icon[c.status]}
            </span>
            <span>
              <span className="font-semibold text-text">{c.label}</span>
              {c.detail && <span className="block text-xs text-muted">{c.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
