import { SalesCall } from "@/components/shared/sales-call";
import { salesCopy } from "@/i18n/sales";
import { customCopy } from "@/i18n/custom";
import { siteOrigin } from "@/lib/brand";
import { unitLabel } from "@/i18n/content";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowDown, Download, FileCheck2 } from "lucide-react";
import { DEFAULT_LOCALE, getDict, INTL_LOCALE, isLocale, type Locale } from "@/i18n";
import { getProductDetail } from "@/lib/catalog";
import { AddToCart } from "@/components/cart/add-to-cart";
import { ProductCard } from "@/components/product/product-card";
import { MobileQuote } from "@/components/product/mobile-quote";
import { ProductGallery } from "@/components/product/product-gallery";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";

export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const p = await getProductDetail(locale, slug);
  if (!p) return {};
  return {
    title: p.seoTitle ?? p.name,
    description: p.seoDescription ?? p.summary ?? undefined,
    alternates: {
      canonical: `/${locale}/product/${slug}`,
      languages: {
        en: `/en/product/${slug}`,
        fa: `/fa/product/${slug}`,
        "zh-CN": `/zh-CN/product/${slug}`,
        "x-default": `/${DEFAULT_LOCALE}/product/${slug}`,
      },
    },
  };
}

function documentLink(value: string | null, origin: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value, origin);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return undefined;
  }
}

export default async function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  const t = getDict(locale);
  const p = await getProductDetail(locale, slug);
  if (!p) notFound();
  const intl = INTL_LOCALE[locale];
  const numbers = new Intl.NumberFormat(intl, { maximumFractionDigits: 4 });
  const media = [...p.images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  const category = { en: p.categoryEn, fa: p.categoryFa, "zh-CN": p.categoryZh }[locale];
  const groups = new Map<string, typeof p.specs>();
  for (const spec of p.specs) {
    const group = groups.get(spec.groupName);
    if (group) group.push(spec);
    else groups.set(spec.groupName, [spec]);
  }
  const groupLabels: Record<string, string> = {
    material: t.storefront.material,
    dimensions: t.storefront.dimensions,
    surface: t.storefront.surface,
    general: t.storefront.general,
  };
  const siteUrl = siteOrigin;
  const datasheet = documentLink(p.datasheetUrl, siteUrl);
  const image = documentLink(media[0]?.url ?? null, siteUrl);
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    description: p.summary ?? undefined,
    image: image ? [image] : undefined,
    category,
  };
  return (
    <div className="store-container store-page product-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Breadcrumbs
        label={t.storefront.breadcrumb}
        canonical={`/${locale}/product/${p.slug}`}
        items={[
          { label: t.nav.home, href: `/${locale}` },
          { label: t.nav.catalog, href: `/${locale}/catalog` },
          {
            label: category,
            href: `/${locale}/catalog?${new URLSearchParams({ category: p.categorySlug })}`,
          },
          { label: p.name },
        ]}
      />
      <div className="store-page-heading flex flex-col items-start gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="store-meta tnum mb-2 break-words">
            {t.prod.sku} <bdi dir="ltr">{p.sku}</bdi>
          </p>
          <h1 className="store-heading store-product-title">
            <bdi>{p.name}</bdi>
          </h1>
        </div>
        {groups.size > 0 && (
          <a href="#specs" className="store-link inline-flex shrink-0 min-h-11 items-center gap-2 text-sm">
            {t.prod.specs}
            <ArrowDown size={16} aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
        <ProductGallery
          key={slug}
          images={media.map(({ id, url, alt }) => ({ id, url, alt: locale === "en" ? alt : p.name }))}
          title={p.name}
          imageLabel={t.storefront.productImage}
          fullLabel={t.storefront.fullImage}
          locale={intl}
        />
        <div className="min-w-0">
          <div id="product-quote" tabIndex={-1} className="store-panel product-quote p-4 sm:p-6">
            <p className="text-xl font-bold text-brand sm:text-2xl">{t.prod.quote_only}</p>
            {p.summary && <p className="mt-3 max-w-[60ch] text-muted">{p.summary}</p>}
            <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-y border-border py-3 text-sm">
              {!p.unverified && (
                <div className="flex items-baseline gap-2">
                  <dt className="text-muted">{t.prod.in_stock}</dt>
                  <dd className="tnum font-bold">
                    <bdi>{numbers.format(p.stock)}</bdi>
                  </dd>
                </div>
              )}
              <div className="flex items-baseline gap-2">
                <dt className="text-muted">{t.prod.sheet}</dt>
                <dd className="font-bold">
                  <bdi>{unitLabel(p.unit, locale)}</bdi>
                </dd>
              </div>
              {p.certificate && (
                <div className="flex items-center gap-1.5">
                  <FileCheck2 size={16} className="text-brand" aria-hidden="true" />
                  <dt>{t.prod.cert}</dt>
                  <dd className="sr-only">{t.admin.active}</dd>
                </div>
              )}
            </dl>
            <p className="store-meta mt-3">{t.storefront.stockReview}</p>
            <div className="mt-4">
              <AddToCart
                key={p.id}
                productId={p.id}
                addLabel={t.prod.add}
                unit={p.unit}
                qtyLabel={`${t.prod.qty} (${unitLabel(p.unit, locale)})`}
                feedback={{
                  added: t.storefront.cartAdded,
                  unavailable: t.storefront.unavailable,
                  invalid: t.cart.validation,
                  full: t.storefront.cartFull,
                }}
              />
              <div className="mt-3 flex flex-wrap items-center gap-x-5">
                <Link
                  href={`/${locale}/cart`}
                  className="store-link inline-flex min-h-11 items-center text-sm"
                >
                  {t.storefront.viewCart}
                </Link>
                <Link
                  href={`/${locale}/custom-order`}
                  className="store-link inline-flex min-h-11 items-center text-sm"
                >
                  {customCopy[locale].title}
                </Link>
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 px-1 text-sm text-muted">
            <span>{salesCopy[locale].help}</span>
            <SalesCall locale={locale} />
          </div>
          {datasheet && (
            <a
              href={datasheet}
              className="store-button store-button--secondary mt-4"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download size={17} aria-hidden="true" />
              {t.storefront.datasheet}
            </a>
          )}
        </div>
      </div>

      <MobileQuote>
        <SalesCall locale={locale} compact />
        <a href="#product-quote" className="store-button">
          {salesCopy[locale].quote}
        </a>
      </MobileQuote>
      {groups.size > 0 && (
        <section className="mt-10 border-t border-border pt-6" aria-labelledby="specs">
          <h2 id="specs" className="store-subheading">
            {t.prod.specs}
          </h2>
          <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
            {[...groups.entries()].map(([group, specs]) => (
              <div key={group} className="store-panel overflow-hidden">
                <table className="w-full table-fixed text-sm">
                  <caption className="border-b border-border bg-surface px-4 py-3 text-start font-bold text-text">
                    {groupLabels[group] ?? group}
                  </caption>
                  <tbody className="divide-y divide-border">
                    {specs.map((spec) => {
                      const label = { en: spec.nameEn, fa: spec.nameFa, "zh-CN": spec.nameZh }[locale];
                      const numeric = spec.valueText == null && spec.valueNumber != null;
                      const value = numeric
                        ? numbers.format(Number(spec.valueNumber))
                        : (spec.valueText ?? "—");
                      return (
                        <tr key={spec.key}>
                          <th scope="row" className="px-4 py-3 text-start font-medium break-words text-muted">
                            {label}
                          </th>
                          <td className="tnum px-4 py-3 text-start font-semibold break-words">
                            <bdi dir={numeric ? "ltr" : "auto"}>
                              {value}
                              {spec.unit ? ` ${spec.unit}` : ""}
                            </bdi>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>
      )}
      {(p.description || p.apps) && (
        <div className="mt-8 grid gap-6 border-t border-border pt-6 md:grid-cols-2">
          {p.description && (
            <section>
              <h2 className="store-subheading">{t.prod.desc}</h2>
              <p className="mt-2 whitespace-pre-line text-muted">{p.description}</p>
            </section>
          )}
          {p.apps && (
            <section>
              <h2 className="store-subheading">{t.prod.apps}</h2>
              <p className="mt-2 whitespace-pre-line text-muted">{p.apps}</p>
            </section>
          )}
        </div>
      )}
      {p.related.length > 0 && (
        <section className="mt-10 border-t border-border pt-6" aria-labelledby="rel">
          <h2 id="rel" className="store-subheading">
            {t.prod.related}
          </h2>
          <div className="store-product-grid store-product-grid--wide mt-4">
            {p.related.map((r) => (
              <ProductCard key={r.slug} p={r} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
