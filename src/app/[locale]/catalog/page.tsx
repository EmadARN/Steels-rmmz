import Link from "next/link";
import type { Metadata } from "next";
import { getDict, isLocale, type Locale } from "@/i18n";
import { searchProducts, getCategories, getGradeValues } from "@/lib/catalog";
import { ProductCard } from "@/components/product/product-card";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : "en") as Locale;
  return { title: getDict(locale).cat.title, alternates: { canonical: `/${locale}/catalog`, languages: { en: "/en/catalog", fa: "/fa/catalog", "zh-CN": "/zh-CN/catalog", "x-default": "/en/catalog" } } };
}

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CatalogPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  const t = getDict(locale);
  const q = str(sp.q), category = str(sp.category), grade = str(sp.grade), sort = str(sp.sort) || "relevance";
  const page = Math.max(1, Number(str(sp.page)) || 1);
  const [result, cats, grades] = await Promise.all([
    searchProducts(locale, { q, category, grade, sort, page }), getCategories(), getGradeValues(),
  ]);
  const totalPages = Math.max(1, Math.ceil(result.total / result.perPage));
  const qs = (override: Record<string, string | undefined>) => {
    const base: Record<string, string> = {};
    if (q) base.q = q; if (category) base.category = category; if (grade) base.grade = grade; if (sort !== "relevance") base.sort = sort; if (page > 1) base.page = String(page);
    for (const [k, v] of Object.entries(override)) { if (v === undefined) delete base[k]; else base[k] = v; }
    const s = new URLSearchParams(base).toString();
    return s ? `?${s}` : "";
  };
  const p = `/${locale}`;
  const catName = (c: typeof cats[number]) => locale === "fa" ? c.nameFa : locale === "zh-CN" ? c.nameZh : c.nameEn;
  const applied: Array<{ label: string; href: string }> = [];
  if (q) applied.push({ label: `${t.cat.search}: ${q}`, href: `${p}/catalog${qs({ q: undefined, page: undefined })}` });
  if (category) applied.push({ label: catName(cats.find((c) => c.slug === category) ?? ({ nameEn: category, nameFa: category, nameZh: category } as never)), href: `${p}/catalog${qs({ category: undefined, page: undefined })}` });
  if (grade) applied.push({ label: `Grade: ${grade}`, href: `${p}/catalog${qs({ grade: undefined, page: undefined })}` });
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold text-text">{t.cat.title}</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <form method="get" action={`${p}/catalog`} className="h-fit rounded-xl border border-border bg-surface p-5 space-y-4 lg:sticky lg:top-24" aria-label={t.cat.filters}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-text">{t.cat.filters}</h2>
            <Link href={`${p}/catalog`} className="cursor-pointer text-xs font-semibold text-brand hover:underline">{t.cat.reset}</Link>
          </div>
          <div>
            <label htmlFor="q" className="mb-1 block text-xs font-semibold text-muted">{t.cat.search}</label>
            <input id="q" name="q" defaultValue={q} className="h-10 w-full rounded-md border border-border bg-bg px-3 text-sm outline-none focus:border-brand" />
          </div>
          <div>
            <label htmlFor="category" className="mb-1 block text-xs font-semibold text-muted">{t.nav.catalog}</label>
            <select id="category" name="category" defaultValue={category} className="h-10 w-full cursor-pointer rounded-md border border-border bg-bg px-3 text-sm">
              <option value="">{t.cat.all}</option>
              {cats.map((c) => <option key={c.id} value={c.slug}>{catName(c)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="grade" className="mb-1 block text-xs font-semibold text-muted">{getDict(locale).prod.specs} — Grade</label>
            <select id="grade" name="grade" defaultValue={grade} className="h-10 w-full cursor-pointer rounded-md border border-border bg-bg px-3 text-sm">
              <option value="">{t.cat.all}</option>
              {grades.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="sort" className="mb-1 block text-xs font-semibold text-muted">{t.cat.sort}</label>
            <select id="sort" name="sort" defaultValue={sort} className="h-10 w-full cursor-pointer rounded-md border border-border bg-bg px-3 text-sm">
              <option value="relevance">{t.cat.sort_relevance}</option>
              <option value="price_asc">{t.cat.sort_price_asc}</option>
              <option value="price_desc">{t.cat.sort_price_desc}</option>
              <option value="name">{t.cat.sort_name}</option>
            </select>
          </div>
          <button type="submit" className="h-10 w-full cursor-pointer rounded-md bg-brand font-bold text-brand-fg hover:bg-brand-hover">{t.cat.filters}</button>
        </form>
        <section aria-live="polite">
          {applied.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-semibold">{t.cat.applied}:</span>
              {applied.map((a) => <Link key={a.href} href={a.href} className="cursor-pointer rounded-full border border-brand/40 bg-brand-subtle px-3 py-1 font-medium text-brand hover:border-brand">{a.label} ✕</Link>)}
            </div>
          )}
          <p className="tnum text-sm text-muted">{result.total} {t.cat.results}</p>
          {result.items.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-border p-12 text-center">
              <p className="font-bold text-text">{t.cat.empty}</p>
              <p className="mt-2 text-sm text-muted">{t.cat.empty_hint}</p>
              <Link href={`${p}/catalog`} className="mt-4 inline-block cursor-pointer rounded-md bg-brand px-5 py-2.5 font-bold text-brand-fg">{t.cat.reset}</Link>
            </div>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                {result.items.map((item) => <ProductCard key={item.slug} p={item} locale={locale} />)}
              </div>
              {totalPages > 1 && (
                <nav className="mt-6 flex items-center justify-center gap-4" aria-label="Pagination">
                  {page > 1 && <Link className="cursor-pointer rounded-md border border-border px-4 py-2 text-sm font-semibold hover:border-brand" href={`${p}/catalog${qs({ page: String(page - 1) })}`}>← {t.cat.page} {page - 1}</Link>}
                  <span className="tnum text-sm text-muted">{t.cat.page} {page} {t.cat.of} {totalPages}</span>
                  {page < totalPages && <Link className="cursor-pointer rounded-md border border-border px-4 py-2 text-sm font-semibold hover:border-brand" href={`${p}/catalog${qs({ page: String(page + 1) })}`}>{t.cat.page} {page + 1} →</Link>}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
