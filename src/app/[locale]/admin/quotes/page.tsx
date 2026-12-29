import { unitLabel } from "@/i18n/content";
import { requirePermission } from "@/lib/guard";
import { desc, inArray } from "drizzle-orm";
import { getDict, INTL_LOCALE, type Locale } from "@/i18n";
import { db } from "@/db";
import { rfqs, rfqItems } from "@/db/schema";
import { formatMinor } from "@/lib/money";
import { markRfqUnderReviewAction, issueQuotationAction } from "@/lib/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminQuotes({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  if (!(await requirePermission("orders.view")).ok)
    return <p role="alert">{getDict(locale).admin.forbidden}</p>;
  const t = getDict(locale);
  const intl = INTL_LOCALE[locale];
  const rows = await db.select().from(rfqs).orderBy(desc(rfqs.id)).limit(50);
  const ids = rows.map((r) => r.id);
  const items = ids.length ? await db.select().from(rfqItems).where(inArray(rfqItems.rfqId, ids)) : [];
  const input = "h-8 w-28 rounded-md border border-border bg-bg px-2 text-xs tnum";
  return (
    <section aria-labelledby="aq">
      <h1 id="aq" className="text-xl font-extrabold text-text">
        {t.admin.quotes}
      </h1>
      {sp.ok && (
        <p role="status" className="mt-3 text-xs font-bold text-success">
          {t.admin.saved}
        </p>
      )}
      {sp.err && (
        <p role="alert" className="mt-3 text-xs font-bold text-error">
          {sp.err === "invalid" ? t.cart.validation : t.storefront.actionFailed}
        </p>
      )}
      <div className="mt-4 space-y-4">
        {rows.map((r) => {
          const myItems = items.filter((i) => i.rfqId === r.id);
          return (
            <article key={r.id} className="overflow-hidden rounded-xl border border-border bg-surface">
              <header className="flex flex-wrap items-center gap-3 border-b border-border p-4 text-sm">
                <span className="tnum font-bold text-brand" dir="ltr">
                  {r.number}
                </span>
                <span className="rounded-full bg-brand-subtle px-3 py-1 text-[11px] font-bold text-brand">
                  {t.status.rfq[r.status]}
                </span>
                <span className="text-muted">
                  {[r.companyName, r.guestName, r.guestPhone].filter(Boolean).join(" · ")} ·{" "}
                  <span dir="ltr">{r.guestEmail ?? "—"}</span>
                </span>
                <span className="tnum ms-auto font-bold text-text">
                  {r.status === "submitted" || r.status === "under_review"
                    ? t.prod.quote_only
                    : formatMinor(r.totalMinor, r.currency, intl)}
                </span>
                {r.status === "submitted" && (
                  <form action={markRfqUnderReviewAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="id" value={r.id} />
                    <button className="cursor-pointer rounded-md border border-brand px-3 py-1.5 text-[11px] font-bold text-brand">
                      {t.admin.under_review}
                    </button>
                  </form>
                )}
              </header>
              {r.note && <p className="border-b border-border px-4 py-2 text-xs text-muted">“{r.note}”</p>}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-xs">
                  <thead className="bg-bg">
                    <tr className="text-muted">
                      <th className="p-2 text-start">SKU</th>
                      <th className="p-2 text-start">{t.prod.qty}</th>
                      <th className="p-2 text-end">{t.prod.unit_price} (IRR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {myItems.map((i) => (
                      <tr key={i.id}>
                        <td className="p-2">
                          <span className="tnum font-bold" dir="ltr">
                            {i.skuSnapshot}
                          </span>
                          <br />
                          {i.nameSnapshot}
                        </td>
                        <td className="tnum p-2">
                          {Number(i.quantity)} {unitLabel(i.unit, locale)}
                        </td>
                        <td className="p-2 text-end">
                          {i.unitPriceMinor != null ? formatMinor(i.unitPriceMinor, r.currency, intl) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {r.status === "under_review" && (
                <form
                  action={issueQuotationAction}
                  className="flex flex-wrap items-end gap-3 border-t border-border p-4"
                >
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="id" value={r.id} />
                  {myItems.map((i) => (
                    <label key={i.id} className="text-[10px] font-semibold text-muted">
                      <span dir="ltr">{i.skuSnapshot}</span> — IRR
                      <input
                        name={`price_${i.id}`}
                        type="number"
                        min="1"
                        required
                        step="1"
                        defaultValue={i.unitPriceMinor ?? ""}
                        placeholder="0"
                        className={`${input} block`}
                        aria-label={`${t.prod.unit_price} ${i.skuSnapshot} (IRR)`}
                      />
                    </label>
                  ))}
                  <label className="text-[10px] font-semibold text-muted">
                    {locale === "fa"
                      ? "اعتبار (روز)"
                      : locale === "zh-CN"
                        ? "有效期（天）"
                        : "Validity (days)"}
                    <input
                      name="validDays"
                      type="number"
                      min="1"
                      max="90"
                      defaultValue={14}
                      className="block h-8 w-20 rounded-md border border-border bg-bg px-2 text-xs tnum"
                    />
                  </label>
                  <label className="grow text-[10px] font-semibold text-muted">
                    {t.admin.note}
                    <input
                      name="sellerNotes"
                      maxLength={2000}
                      className="block h-8 w-full min-w-40 rounded-md border border-border bg-bg px-2 text-xs"
                    />
                  </label>
                  <button
                    type="submit"
                    className="h-9 cursor-pointer rounded-md bg-brand px-4 text-xs font-bold text-brand-fg hover:bg-brand-hover"
                  >
                    {t.admin.issue}
                  </button>
                </form>
              )}
            </article>
          );
        })}
        {rows.length === 0 && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted">
            {t.acct.none}
          </p>
        )}
      </div>
    </section>
  );
}
