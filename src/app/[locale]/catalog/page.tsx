import { Brochure } from "@/components/product/brochure";
import { CompareGrid } from "@/components/product/compare-grid";
import { SalesCall } from "@/components/shared/sales-call";
import { salesCopy } from "@/i18n/sales";
import { SteelMotion } from "@/components/shared/steel-motion";
import { customCopy } from "@/i18n/custom";
import { getEditorial } from "@/i18n/editorial";
import Link from "next/link";
import Form from "next/form";
import type { Metadata } from "next";
import { ArrowRight, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { DEFAULT_LOCALE, getDict, INTL_LOCALE, isLocale, LOCALES, type Locale } from "@/i18n";
import { localizedName, unitLabel } from "@/i18n/content";
import { CATALOG_FACETS, searchProducts, getCategories, getCatalogFacets } from "@/lib/catalog";
import { ProductCard } from "@/components/product/product-card";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/catalog">): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const slug = first((await searchParams).category);
  const category = slug ? (await getCategories()).find((item) => item.slug === slug) : undefined;
  const path = category ? `/catalog?${new URLSearchParams({ category: category.slug })}` : "/catalog";
  return {
    title: category ? localizedName(locale, category) : getDict(locale).cat.title,
    description: [category && localizedName(locale, category), getEditorial(locale).familiesIntro]
      .filter(Boolean)
      .join(" · "),
    alternates: {
      canonical: `/${locale}${path}`,
      languages: Object.fromEntries([
        ...LOCALES.map((item) => [item, `/${item}${path}`]),
        ["x-default", `/${DEFAULT_LOCALE}${path}`],
      ]),
    },
  };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

function CatalogSelect({
  id,
  name,
  label,
  value,
  choices,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  choices: [string, string][];
}) {
  return (
    <div>
      <label className="store-label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <select id={id} name={name} defaultValue={value} className="store-field">
          {choices.map(([key, title]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute end-3 top-3.5 text-muted"
        />
      </div>
    </div>
  );
}

export default async function CatalogPage({ params, searchParams }: PageProps<"/[locale]/catalog">) {
  const locale = (await params).locale as Locale;
  const sp = await searchParams;
  const t = getDict(locale);
  const catalog = `/${locale}/catalog`;
  const q = first(sp.q).trim().slice(0, 160);
  const category = first(sp.category);
  const facets = Object.fromEntries(CATALOG_FACETS.map((key) => [key, first(sp[key]).slice(0, 160)]));
  const availability = first(sp.availability) === "in_stock" ? "in_stock" : "";
  const sort = first(sp.sort) === "name" ? "name" : "relevance";
  const [result, categories, availableFacets] = await Promise.all([
    searchProducts(locale, { q, category, facets, availability, sort, page: Number(first(sp.page)) }),
    getCategories(),
    getCatalogFacets(),
  ]);
  const currentCategory = categories.find((item) => item.slug === category);
  const title = currentCategory ? localizedName(locale, currentCategory) : t.cat.title;
  const description =
    currentCategory &&
    {
      en: currentCategory.descriptionEn,
      fa: currentCategory.descriptionFa,
      "zh-CN": currentCategory.descriptionZh,
    }[locale];
  const page = result.page;
  const totalPages = Math.max(1, Math.ceil(result.total / result.perPage));
  const format = new Intl.NumberFormat(INTL_LOCALE[locale]);

  function url(override: Record<string, string>) {
    const query = new URLSearchParams();
    const fields = {
      q,
      category,
      ...facets,
      availability,
      sort: sort === "relevance" ? "" : sort,
      ...override,
    };
    for (const [key, value] of Object.entries(fields)) if (value) query.set(key, value);
    return query.size ? `${catalog}?${query}` : catalog;
  }

  const active = [
    { key: "q", value: q, label: t.cat.search },
    { key: "category", value: category, label: t.storefront.category, display: currentCategory && title },
    ...CATALOG_FACETS.map((key) => {
      const facet = availableFacets.find((item) => item.key === key);
      return {
        key,
        value: facets[key],
        label: facet ? localizedName(locale, facet) : key === "grade" ? t.storefront.grade : t.cat.filters,
      };
    }),
    { key: "availability", value: availability, label: t.storefront.availability, display: t.prod.in_stock },
  ].filter((entry) => entry.value);
  const primaryFacets = availableFacets.filter(({ key }) => key === "grade" || key === "material");
  const technicalFacets = availableFacets.filter(({ key }) => key !== "grade" && key !== "material");
  const formKey = url({});
  const sortOptions: [string, string][] = [
    ["relevance", t.cat.sort_relevance],
    ["name", t.cat.sort_name],
  ];

  function filters(id: string) {
    function facetSelect(facet: (typeof availableFacets)[number]) {
      return (
        <CatalogSelect
          key={facet.key}
          id={`${id}-${facet.key}`}
          name={facet.key}
          label={localizedName(locale, facet)}
          value={facets[facet.key]}
          choices={[
            ["", t.cat.all],
            ...facet.choices.map((value): [string, string] => [
              value,
              facet.unit ? `${value} ${facet.unit}` : value,
            ]),
          ]}
        />
      );
    }
    return (
      <Form
        key={formKey}
        action={catalog}
        prefetch={false}
        className="grid gap-4 p-4 sm:p-5"
        aria-label={t.cat.filters}
      >
        <div>
          <label className="store-label" htmlFor={`${id}-q`}>
            {t.cat.search}
          </label>
          <input
            id={`${id}-q`}
            name="q"
            type="search"
            dir="auto"
            maxLength={160}
            defaultValue={q}
            className="store-field"
          />
        </div>
        <CatalogSelect
          id={`${id}-category`}
          name="category"
          label={t.storefront.category}
          value={category}
          choices={[
            ["", t.cat.all],
            ...categories.map((item): [string, string] => [item.slug, localizedName(locale, item)]),
          ]}
        />
        {primaryFacets.map(facetSelect)}
        <CatalogSelect
          id={`${id}-availability`}
          name="availability"
          label={t.storefront.availability}
          value={availability}
          choices={[
            ["", t.cat.all],
            ["in_stock", t.prod.in_stock],
          ]}
        />
        {technicalFacets.length > 0 && (
          <details
            className="store-disclosure store-facet border-y border-border"
            open={technicalFacets.some(({ key }) => facets[key]) || undefined}
          >
            <summary className="text-sm font-semibold">
              {t.prod.specs}
              <ChevronDown size={16} className="store-chevron shrink-0 text-muted" aria-hidden="true" />
            </summary>
            <div className="grid gap-3 pb-4">{technicalFacets.map(facetSelect)}</div>
          </details>
        )}
        {id === "mobile-filter" ? (
          <CatalogSelect
            id={`${id}-sort`}
            name="sort"
            label={t.cat.sort}
            value={sort}
            choices={sortOptions}
          />
        ) : (
          <input type="hidden" name="sort" value={sort} />
        )}
        <button type="submit" className="store-button">
          {t.storefront.apply}
        </button>
        {(active.length > 0 || sort !== "relevance") && (
          <Link href={catalog} className="store-link py-2 text-center text-sm">
            {t.cat.reset}
          </Link>
        )}
      </Form>
    );
  }

  return (
    <div className="store-container store-page catalog-page">
      <Breadcrumbs
        label={t.storefront.breadcrumb}
        canonical={
          currentCategory ? `${catalog}?${new URLSearchParams({ category: currentCategory.slug })}` : catalog
        }
        items={[
          { label: t.nav.home, href: `/${locale}` },
          ...(currentCategory ? [{ label: t.cat.title, href: catalog }] : []),
          { label: title },
        ]}
      />
      <div className="editorial-catalog-heading">
        <div className="editorial-catalog-intro">
          <div>
            <h1 className="store-heading">{title}</h1>
            <p>{description || t.storefront.catalogIntro}</p>
            <Link href={`/${locale}/custom-order`} className="catalog-request">
              <span className="sm:hidden">{customCopy[locale].link}</span>
              <span className="hidden sm:inline">{customCopy[locale].title}</span>
              <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
            </Link>
          </div>
          <SteelMotion variant="catalog" />
        </div>
        <Brochure locale={locale} />
        {categories.length > 0 && (
          <nav aria-label={t.storefront.categories} className="mt-5">
            <ul className="category-strip flex lg:flex-wrap gap-2">
              <li>
                <Link
                  href={url({ category: "" })}
                  prefetch={false}
                  aria-current={!category ? "page" : undefined}
                  className="store-category-filter"
                >
                  {t.cat.all}
                </Link>
              </li>
              {categories.map((item) => (
                <li key={item.id} className="min-w-0">
                  <Link
                    href={url({ category: item.slug })}
                    prefetch={false}
                    aria-current={item.slug === category ? "page" : undefined}
                    className="store-category-filter"
                  >
                    {localizedName(locale, item)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)] xl:gap-8">
        <aside className="store-desktop-filters store-panel h-fit">
          <h2 className="flex items-center gap-2 border-b border-border px-5 py-4 font-bold">
            <SlidersHorizontal size={18} aria-hidden="true" />
            {t.cat.filters}
          </h2>
          {filters("desktop-filter")}
        </aside>
        <details key={formKey} className="store-disclosure store-mobile-disclosure store-panel">
          <summary className="flex min-h-12 items-center gap-3 px-4 py-3 font-bold">
            <SlidersHorizontal size={18} aria-hidden="true" />
            {t.cat.filters}
            {active.length > 0 && <span className="store-chip">{format.format(active.length)}</span>}
            <ChevronDown size={18} aria-hidden="true" className="store-chevron ms-auto" />
          </summary>
          <div className="border-t border-border">{filters("mobile-filter")}</div>
        </details>
        <section className="min-w-0" aria-label={t.cat.title}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p role="status" className="flex min-h-10 items-center gap-1.5 text-sm font-semibold text-muted">
              <bdi className="tnum">{format.format(result.total)}</bdi>{" "}
              {result.total === 1 ? t.storefront.singleResult : t.cat.results}
            </p>
            {result.total > 0 && (
              <Form
                key={formKey}
                action={catalog}
                prefetch={false}
                className="hidden items-end gap-2 lg:flex"
                aria-label={t.cat.sort}
              >
                {Object.entries({ q, category, ...facets, availability }).map(
                  ([key, value]) => value && <input key={key} type="hidden" name={key} value={value} />,
                )}
                <CatalogSelect
                  id="desktop-filter-sort"
                  name="sort"
                  label={t.cat.sort}
                  value={sort}
                  choices={sortOptions}
                />
                <button type="submit" className="store-button store-button--secondary">
                  {t.storefront.applySort}
                </button>
              </Form>
            )}
          </div>
          {active.length > 0 && (
            <ul aria-label={t.cat.applied} className="mt-3 flex flex-wrap items-center gap-2">
              {active.map(({ key, value, label, display }) => (
                <li key={key} className="min-w-0">
                  <Link
                    href={url({ [key]: "" })}
                    prefetch={false}
                    aria-label={`${t.storefront.removeFilter} ${label}: ${display || value}`}
                    className="store-chip min-h-9 max-w-full"
                  >
                    <span className="min-w-0 break-words">
                      {label}: <bdi>{display || value}</bdi>
                    </span>
                    <X size={15} className="shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {result.items.length === 0 ? (
            <div className="store-panel store-empty mt-4">
              <Search size={28} className="mx-auto mb-4 text-brand" aria-hidden="true" />
              <h2 className="store-subheading">
                {active.length ? salesCopy[locale].noMatch : salesCopy[locale].noStock}
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-muted">{salesCopy[locale].request}</p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link href={`/${locale}/custom-order#rfq-heading`} className="store-button">
                  {salesCopy[locale].quote}
                </Link>
                <SalesCall locale={locale} />
              </div>
              {active.length > 0 && (
                <Link href={catalog} className="store-link mt-4">
                  {t.cat.reset}
                </Link>
              )}
            </div>
          ) : (
            <CompareGrid
              key={`${formKey}-${page}`}
              locale={locale}
              close={t.site.close}
              unitLabel={t.prod.sheet}
              items={result.items.map(({ slug, sku, name, imageUrl, specs, unit }) => ({
                slug,
                sku,
                name,
                imageUrl,
                specs,
                unit: unitLabel(unit, locale),
                price: t.prod.quote_only,
              }))}
            >
              {result.items.map((item, index) => (
                <ProductCard key={item.slug} p={item} locale={locale} priority={index === 0} heading="h2" />
              ))}
            </CompareGrid>
          )}
          {totalPages > 1 && (
            <nav
              className="mt-6 flex flex-wrap items-center justify-center gap-3"
              aria-label={t.storefront.pagination}
            >
              {page > 1 && (
                <Link
                  rel="prev"
                  className="store-button store-button--secondary"
                  href={url({ page: String(page - 1) })}
                >
                  {t.storefront.previous}
                </Link>
              )}
              <span className="store-meta tnum" aria-current="page">
                {t.cat.page} {format.format(page)} {t.cat.of} {format.format(totalPages)}
              </span>
              {page < totalPages && (
                <Link
                  rel="next"
                  className="store-button store-button--secondary"
                  href={url({ page: String(page + 1) })}
                >
                  {t.storefront.next}
                </Link>
              )}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
