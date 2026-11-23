import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDict, INTL_LOCALE, isLocale, type Locale } from "@/i18n";
import { getProductDetail } from "@/lib/catalog";
import { formatMinor } from "@/lib/money";
import { AddToCart } from "@/components/cart/add-to-cart";
import { ProductCard } from "@/components/product/product-card";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = (isLocale(raw) ? raw : "en") as Locale;
  const p = await getProductDetail(locale, slug);
  if (!p) return {};
  return {
    title: p.seoTitle ?? p.name,
    description: p.seoDescription ?? p.summary ?? undefined,
    alternates: { canonical: `/${locale}/product/${slug}`, languages: { en: `/en/product/${slug}`, fa: `/fa/product/${slug}`, "zh-CN": `/zh-CN/product/${slug}`, "x-default": `/en/product/${slug}` } },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  const t = getDict(locale);
  const p = await getProductDetail(locale, slug);
  if (!p) notFound();
  const intl = INTL_LOCALE[locale];
  const primary = p.images.find((i) => i.isPrimary) ?? p.images[0];
  const price = p.priceMode === "indicative" && p.priceMinor != null ? `${t.prod.from} ${formatMinor(p.priceMinor, p.currency, intl)}` : t.prod.quote_only;
  const catName = locale === "fa" ? p.categoryFa : locale === "zh-CN" ? p.categoryZh : p.categoryEn;
  const specName = (s: typeof p.specs[number]) => locale === "fa" ? s.nameFa : locale === "zh-CN" ? s.nameZh : s.nameEn;
  const attrLabel: Record<string, string> = { material: locale === "fa" ? "متریال" : locale === "zh-CN" ? "材料" : "Material", dimensions: locale === "fa" ? "ابعاد" : locale === "zh-CN" ? "尺寸" : "Dimensions", surface: locale === "fa" ? "پرداخت سطح" : locale === "zh-CN" ? "表面" : "Surface", general: locale === "fa" ? "عمومی" : locale === "zh-CN" ? "通用" : "General" };
  const groups = new Map<string, typeof p.specs>();
  for (const s of p.specs) groups.set(s.groupName, [...(groups.get(s.groupName) ?? []), s]);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const jsonLd: Record<string, unknown> = { "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: p.summary ?? undefined, image: primary ? [`${siteUrl}${primary.url}`] : undefined, category: catName };
  if (p.priceMode === "indicative" && p.priceMinor != null) {
    jsonLd.offers = { "@type": "Offer", price: p.currency === "IRR" || p.currency === "IRT" ? p.priceMinor : p.priceMinor / 100, priceCurrency: p.currency, availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${siteUrl}/${locale}/product/${p.slug}` };
  }
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="text-xs text-muted" aria-label="Breadcrumb">
        <Link href={`/${locale}`} className="hover:text-brand">{t.nav.home}</Link><span aria-hidden="true"> / </span>
        <Link href={`/${locale}/catalog?category=${p.categorySlug}`} className="hover:text-brand">{catName}</Link><span aria-hidden="true"> / </span>
        <span className="text-text">{p.name}</span>
      </nav>
      <div className="mt-5 grid gap-8 lg:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface">
          {primary && <Image src={primary.url} alt={primary.alt || p.name} fill priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />}
          {p.demo && <span className="absolute top-3 start-3 rounded bg-warning/90 px-2 py-0.5 text-[11px] font-bold text-white">{t.prod.demo}</span>}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold leading-snug text-text md:text-3xl">{p.name}</h1>
          <p className="tnum mt-2 text-xs uppercase tracking-wide text-muted">{t.prod.sku}: {p.sku}</p>
          {p.summary && <p className="mt-4 leading-relaxed text-muted">{p.summary}</p>}
          <p className="mt-5 text-2xl font-extrabold text-brand">{price}</p>
          <p className="tnum mt-1 text-xs text-muted">{t.prod.in_stock}: {p.stock} · {t.prod.sheet}: {p.unit}{p.certificate ? ` · ${t.prod.cert}` : ""}</p>
          <div className="mt-6 rounded-xl border border-border bg-surface p-5">
            <AddToCart productId={p.id} addLabel={t.prod.add} qtyLabel={t.prod.qty} />
            <Link href={`/${locale}/cart`} className="mt-3 block text-center text-xs font-semibold text-brand hover:underline">{t.nav.cart} →</Link>
          </div>
          {p.description && <p className="mt-6 text-sm leading-relaxed text-muted">{p.description}</p>}
        </div>
      </div>
      {groups.size > 0 && (
        <section className="mt-10" aria-labelledby="specs">
          <h2 id="specs" className="text-xl font-extrabold text-text">{t.prod.specs}</h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="bg-surface text-start"><tr>{[...groups.keys()].map((g) => <th key={g} className="px-4 py-2 text-start font-bold text-brand">{attrLabel[g] ?? g}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                <tr>{[...groups.entries()].map(([g, items]) => (
                  <td key={g} className="align-top px-4 py-3">
                    <dl className="space-y-2">{items.map((s) => (
                      <div key={s.key} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-1.5 last:border-0">
                        <dt className="text-muted">{specName(s)}</dt>
                        <dd className="tnum font-semibold text-text">{String(s.value ?? "—")}{s.unit ? ` ${s.unit}` : ""}</dd>
                      </div>
                    ))}</dl>
                  </td>
                ))}</tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
      {p.apps && (<section className="mt-8"><h2 className="text-xl font-extrabold text-text">{t.prod.apps}</h2><p className="mt-2 text-sm leading-relaxed text-muted">{p.apps}</p></section>)}
      {p.related.length > 0 && (
        <section className="mt-10 pb-6" aria-labelledby="rel">
          <h2 id="rel" className="text-xl font-extrabold text-text">{t.prod.related}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{p.related.map((r) => <ProductCard key={r.slug} p={r} locale={locale} />)}</div>
        </section>
      )}
    </div>
  );
}
