import { requirePermission } from "@/lib/guard";
import { desc } from "drizzle-orm";
import { getDict, INTL_LOCALE, type Locale } from "@/i18n";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { formatMinor } from "@/lib/money";
import { ORDER_TRANSITIONS } from "@/lib/states";
import { setOrderStatusAction } from "@/lib/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminOrders({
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
  const rows = await db.select().from(orders).orderBy(desc(orders.id)).limit(100);
  return (
    <section aria-labelledby="ao">
      <h1 id="ao" className="text-xl font-extrabold text-text">
        {t.admin.orders}
      </h1>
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
            <tr className="text-xs text-muted">
              <th className="p-3 text-start">{t.acct.number}</th>
              <th className="p-3 text-start">{t.acct.date}</th>
              <th className="p-3 text-start">{t.acct.total}</th>
              <th className="p-3 text-start">{t.acct.status}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((o) => {
              const next = ORDER_TRANSITIONS[o.status].filter((status) => status !== "confirmed");
              return (
                <tr key={o.id}>
                  <td className="tnum p-3 font-bold text-brand" dir="ltr">
                    {o.number}
                  </td>
                  <td className="tnum p-3 text-muted">{o.createdAt.toLocaleDateString(intl)}</td>
                  <td className="tnum p-3">{formatMinor(o.totalMinor, o.currency, intl)}</td>
                  <td className="p-3">
                    {next.length === 0 ? (
                      <span className="text-xs font-semibold text-muted">{t.status.order[o.status]}</span>
                    ) : (
                      <form action={setOrderStatusAction} className="flex items-center gap-2">
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="id" value={o.id} />
                        <select
                          name="status"
                          defaultValue=""
                          className="h-8 cursor-pointer rounded-md border border-border bg-bg px-2 text-xs"
                          aria-label={t.acct.status}
                        >
                          <option value="" disabled>
                            {t.status.order[o.status]}
                          </option>
                          {next.map((s) => (
                            <option key={s} value={s}>
                              {t.status.order[s]}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          aria-label={t.admin.save}
                          className="cursor-pointer rounded-md bg-brand px-3 py-1.5 text-[11px] font-bold text-brand-fg"
                        >
                          →
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-muted">
                  {t.acct.none}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
