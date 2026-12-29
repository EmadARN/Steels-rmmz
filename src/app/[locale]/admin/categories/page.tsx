import { asc, sql } from "drizzle-orm";
import { getDict, type Locale } from "@/i18n";
import { requirePermission } from "@/lib/guard";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { createCategoryAction, toggleCategoryAction } from "@/lib/actions/admin-taxonomy";

export const dynamic = "force-dynamic";

export default async function AdminCategories({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  const gate = await requirePermission("products.view");
  if (!gate.ok) redirect(`/${locale}/admin`);
  const t = getDict(locale);
  const [rows, counts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sort), asc(categories.id)),
    db
      .select({
        categoryId: products.categoryId,
        n: sql<number>`count(*)::int`,
      })
      .from(products)
      .groupBy(products.categoryId),
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [c.categoryId, Number(c.n)]));
  const nameOf = (c: (typeof rows)[number]) =>
    locale === "fa" ? c.nameFa : locale === "zh-CN" ? c.nameZh : c.nameEn;
  const input =
    "h-9 w-full rounded-md border border-border bg-bg px-3 text-xs outline-none focus:border-brand";
  return (
    <section aria-labelledby="acat">
      <h1 id="acat" className="text-xl font-extrabold text-text">
        {t.admin.categories}
      </h1>
      {sp.ok && (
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
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-surface">
            <tr className="text-xs text-muted">
              <th className="p-3 text-start">{t.admin.slug}</th>
              <th className="p-3 text-start">
                {locale === "fa" ? "نام" : locale === "zh-CN" ? "名称" : "Name"}
              </th>
              <th className="p-3 text-end">SKU</th>
              <th className="p-3 text-start">{t.admin.active}</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="tnum p-3 text-xs" dir="ltr">
                  {c.slug}
                </td>
                <td className="p-3 font-semibold text-text">{nameOf(c)}</td>
                <td className="tnum p-3 text-end">{countMap[c.id] ?? 0}</td>
                <td className="p-3 text-xs font-bold">
                  {c.isActive ? (
                    <span className="text-success">{t.admin.active}</span>
                  ) : (
                    <span className="text-muted">{t.admin.inactive}</span>
                  )}
                </td>
                <td className="p-3 text-end">
                  <form action={toggleCategoryAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="active" value={c.isActive ? "0" : "1"} />
                    <button
                      type="submit"
                      className="cursor-pointer rounded-md border border-border px-3 py-1.5 text-[11px] font-semibold text-muted hover:text-text"
                    >
                      {c.isActive ? t.admin.unpublish : t.admin.publish}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form
        action={createCategoryAction}
        className="mt-6 grid gap-3 rounded-xl border border-border bg-surface p-5 sm:grid-cols-2"
      >
        <h2 className="font-bold text-text sm:col-span-2">{t.admin.create_category}</h2>
        <input type="hidden" name="locale" value={locale} />
        <input
          name="slug"
          required
          pattern="[a-z0-9-]{2,80}"
          placeholder="slug-like-this"
          aria-label={t.admin.slug}
          dir="ltr"
          className={input}
        />
        <input
          name="nameEn"
          required
          minLength={2}
          maxLength={120}
          placeholder={t.admin.name_en}
          aria-label={t.admin.name_en}
          className={input}
        />
        <input
          name="nameFa"
          required
          minLength={2}
          maxLength={120}
          placeholder={t.admin.name_fa}
          aria-label={t.admin.name_fa}
          className={input}
        />
        <input
          name="nameZh"
          required
          minLength={2}
          maxLength={120}
          placeholder={t.admin.name_zh}
          aria-label={t.admin.name_zh}
          className={input}
        />
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="h-10 cursor-pointer rounded-md bg-brand px-6 font-bold text-brand-fg hover:bg-brand-hover"
          >
            {t.admin.create_category}
          </button>
        </div>
      </form>
    </section>
  );
}
