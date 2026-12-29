import { unitLabel } from "@/i18n/content";
import { requirePermission } from "@/lib/guard";
import { ilike, or, desc, asc, inArray } from "drizzle-orm";
import { getDict, type Locale } from "@/i18n";
import { db } from "@/db";
import { products, categories, productTranslations } from "@/db/schema";
import { setProductPublishedAction, createProductAction } from "@/lib/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminProducts({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  if (!(await requirePermission("products.view")).ok)
    return <p role="alert">{getDict(locale).admin.forbidden}</p>;
  const t = getDict(locale);
  const q = (sp.q ?? "").trim();
  const cats = await db.select().from(categories).orderBy(asc(categories.sort));
  const rows = await db
    .select({ p: products })
    .from(products)
    .where(q ? or(ilike(products.sku, `%${q}%`), ilike(products.slug, `%${q}%`)) : undefined)
    .orderBy(desc(products.id))
    .limit(100);
  const ids = rows.map((r) => r.p.id);
  const names = ids.length
    ? await db.select().from(productTranslations).where(inArray(productTranslations.productId, ids))
    : [];
  const nameOf = (id: number) =>
    names.find((n) => n.productId === id && n.locale === locale)?.name ??
    names.find((n) => n.productId === id && n.locale === "en")?.name ??
    "";
  const input =
    "h-9 w-full rounded-md border border-border bg-bg px-3 text-sm outline-none focus:border-brand";
  return (
    <section aria-labelledby="ap">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="ap" className="text-xl font-extrabold text-text">
          {t.admin.products}
        </h1>
        <form method="get" className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="SKU / slug…"
            aria-label={t.cat.search}
            className={input}
          />
          <button className="cursor-pointer rounded-md border border-border px-3 text-sm font-semibold">
            {t.cat.search}
          </button>
        </form>
      </div>
      {sp.ok === "saved" && (
        <p role="status" className="mt-3 text-xs font-bold text-success">
          {t.admin.saved}
        </p>
      )}
      {sp.err && (
        <p role="alert" className="mt-3 text-xs font-bold text-error">
          {sp.err === "forbidden"
            ? t.admin.forbidden
            : sp.err === "invalid"
              ? t.cart.validation
              : t.storefront.actionFailed}
        </p>
      )}
      <div className="mt-4 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-surface">
            <tr className="text-start text-xs text-muted">
              <th className="p-3 text-start">SKU</th>
              <th className="p-3 text-start">{t.nav.catalog}</th>
              <th className="p-3 text-start">{t.prod.pending_verification}</th>
              <th className="p-3 text-start">{t.prod.in_stock}</th>
              <th className="p-3 text-start">{t.admin.publish}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(({ p }) => (
              <tr key={p.id}>
                <td className="p-3">
                  <span className="tnum font-bold text-brand" dir="ltr">
                    {p.sku}
                  </span>
                  <br />
                  <span className="text-xs text-muted">{nameOf(p.id)}</span>
                </td>
                <td className="p-3 text-muted">
                  {
                    cats.find((c) => c.id === p.categoryId)?.[
                      locale === "fa" ? "nameFa" : locale === "zh-CN" ? "nameZh" : "nameEn"
                    ]
                  }
                </td>
                <td className="p-3">{p.demo ? "✓" : "—"}</td>
                <td className="tnum p-3">{p.stockOnHand}</td>
                <td className="p-3">
                  <form action={setProductPublishedAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="id" value={p.id} />
                    <button
                      name="publish"
                      value={p.isPublished ? "0" : "1"}
                      className={`cursor-pointer rounded-md px-3 py-1.5 text-[11px] font-bold ${p.isPublished ? "bg-success/15 text-success" : "bg-error/10 text-error"}`}
                    >
                      {p.isPublished ? t.admin.unpublish : t.admin.publish}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="mt-6 rounded-xl border border-border bg-surface p-5">
        <summary className="cursor-pointer font-bold text-text">{t.admin.create_product}</summary>
        <form action={createProductAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="locale" value={locale} />
          <input
            name="sku"
            required
            placeholder="SKU (e.g. SS-SHEET-304-15)"
            dir="ltr"
            className={input}
            aria-label="SKU"
          />
          <input
            name="slug"
            required
            placeholder={t.admin.slug}
            dir="ltr"
            pattern="[a-z0-9\-]+"
            className={input}
            aria-label={t.admin.slug}
          />
          <select
            name="categoryId"
            required
            className="h-9 cursor-pointer rounded-md border border-border bg-bg px-3 text-sm"
            aria-label={t.admin.categories}
          >
            {cats
              .filter((c) => c.isActive)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "fa" ? c.nameFa : locale === "zh-CN" ? c.nameZh : c.nameEn}
                </option>
              ))}
          </select>
          <select
            name="family"
            required
            className="h-9 cursor-pointer rounded-md border border-border bg-bg px-3 text-sm"
            aria-label={t.storefront.browseFamilies}
          >
            {["sheet", "coil", "bar", "pipe"].map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <select
            name="unit"
            className="h-9 cursor-pointer rounded-md border border-border bg-bg px-3 text-sm"
            aria-label={t.prod.sheet}
          >
            {["kg", "meter", "piece", "sheet"].map((u) => (
              <option key={u} value={u}>
                {unitLabel(u, locale)}
              </option>
            ))}
          </select>
          <input name="nameEn" required placeholder={t.admin.name_en} className={input} />
          <input name="nameFa" required placeholder={t.admin.name_fa} className={input} />
          <input name="nameZh" required placeholder={t.admin.name_zh} className={input} />
          <p className="text-sm text-muted">{t.prod.quote_only}</p>
          <input
            name="stock"
            type="number"
            min="0"
            defaultValue={0}
            placeholder={t.prod.in_stock}
            aria-label={t.prod.in_stock}
            dir="ltr"
            className={`${input} tnum`}
          />
          <label className="flex items-center gap-2 text-sm font-semibold text-text">
            <input type="checkbox" name="publish" value="1" className="h-4 w-4 accent-[var(--brand)]" />{" "}
            {t.admin.publish}
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="h-10 cursor-pointer rounded-md bg-brand px-6 font-bold text-brand-fg hover:bg-brand-hover"
            >
              {t.admin.create_product}
            </button>
          </div>
        </form>
      </details>
    </section>
  );
}
