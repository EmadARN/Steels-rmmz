import { requirePermission } from "@/lib/guard";
import Link from "next/link";
import { desc, inArray } from "drizzle-orm";
import { getDict, INTL_LOCALE, type Locale } from "@/i18n";
import { db } from "@/db";
import { payments, orders, paymentDocuments } from "@/db/schema";
import { formatMinor } from "@/lib/money";
import {
  verifyPaymentAction,
  rejectPaymentAction,
  markPaymentUnderVerificationAction,
} from "@/lib/actions/admin";

export const dynamic = "force-dynamic";
const OPEN = ["awaiting_transfer", "proof_submitted", "under_verification", "partially_paid"] as const;

export default async function AdminPayments({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  if (!(await requirePermission("payments.verify")).ok)
    return <p role="alert">{getDict(locale).admin.forbidden}</p>;
  const t = getDict(locale);
  const intl = INTL_LOCALE[locale];
  const rows = await db
    .select()
    .from(payments)
    .where(inArray(payments.status, [...OPEN]))
    .orderBy(desc(payments.id))
    .limit(50);
  const orderIds = [...new Set(rows.map((r) => r.orderId))];
  const orderRows = orderIds.length ? await db.select().from(orders).where(inArray(orders.id, orderIds)) : [];
  const paymentIds = rows.map((r) => r.id);
  const docs = paymentIds.length
    ? await db.select().from(paymentDocuments).where(inArray(paymentDocuments.paymentId, paymentIds))
    : [];
  const input = "h-9 w-32 rounded-md border border-border bg-bg px-3 text-sm tnum";
  return (
    <section aria-labelledby="apm">
      <h1 id="apm" className="text-xl font-extrabold text-text">
        {t.admin.payments}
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
      <div className="mt-4 space-y-4">
        {rows.map((pmt) => {
          const order = orderRows.find((o) => o.id === pmt.orderId);
          if (order?.status === "cancelled") return null;
          const pdocs = docs.filter((d) => d.paymentId === pmt.id);
          return (
            <article key={pmt.id} className="rounded-xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <Link href={`/${locale}/admin/orders`} className="soft-link tnum font-bold" dir="ltr">
                  {order?.number ?? `#${pmt.orderId}`}
                </Link>
                <span className="rounded-full bg-brand-subtle px-3 py-1 text-[11px] font-bold text-brand">
                  {t.status.payment[pmt.status]}
                </span>
                <span className="tnum ms-auto font-extrabold text-text">
                  {formatMinor(pmt.amountMinor, pmt.currency, intl)}
                </span>
              </div>
              {pdocs.length > 0 && (
                <ul className="mt-2 text-[11px] text-muted">
                  {pdocs.map((d) => (
                    <li key={d.id}>
                      <a
                        className="soft-link font-semibold break-words"
                        href={`/${locale}/admin/payments/${pmt.id}/doc/${d.id}`}
                        dir="ltr"
                      >
                        📎 {d.originalName} ({Math.round(d.sizeBytes / 1024)} KB)
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-border pt-3">
                {pmt.status === "proof_submitted" && (
                  <form action={markPaymentUnderVerificationAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="id" value={pmt.id} />
                    <button
                      type="submit"
                      className="h-9 cursor-pointer rounded-md border border-brand px-4 text-xs font-bold text-brand hover:bg-brand-subtle"
                    >
                      {t.admin.under_verification}
                    </button>
                  </form>
                )}
                {(pmt.status === "under_verification" || pmt.status === "partially_paid") && (
                  <>
                    <form action={verifyPaymentAction} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={pmt.id} />
                      <label className="text-[10px] font-semibold text-muted">
                        {t.admin.amount} (IRR)
                        <input
                          name="amountIrt"
                          type="number"
                          min="1"
                          required
                          defaultValue={pmt.amountMinor}
                          dir="ltr"
                          className={`${input} block`}
                        />
                      </label>
                      <label className="grow text-[10px] font-semibold text-muted">
                        {t.admin.note}
                        <input
                          name="note"
                          maxLength={500}
                          className="block h-9 w-full min-w-40 rounded-md border border-border bg-bg px-3 text-xs"
                        />
                      </label>
                      <button
                        type="submit"
                        className="h-9 cursor-pointer rounded-md bg-success px-4 text-xs font-bold text-white"
                      >
                        {t.admin.verify}
                      </button>
                    </form>
                    <form action={rejectPaymentAction} className="flex items-end gap-2">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={pmt.id} />
                      <label className="text-[10px] font-semibold text-muted">
                        {t.admin.note}
                        <input
                          name="note"
                          required
                          maxLength={500}
                          className="block h-9 w-40 rounded-md border border-border bg-bg px-3 text-xs"
                        />
                      </label>
                      <button
                        type="submit"
                        className="h-9 cursor-pointer rounded-md bg-error px-4 text-xs font-bold text-white"
                      >
                        {t.admin.reject}
                      </button>
                    </form>
                  </>
                )}
                {pmt.status === "awaiting_transfer" && (
                  <p className="text-[11px] text-muted">{t.status.payment.awaiting_transfer}</p>
                )}
              </div>
            </article>
          );
        })}
        {rows.length === 0 && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted">—</p>
        )}
      </div>
    </section>
  );
}
