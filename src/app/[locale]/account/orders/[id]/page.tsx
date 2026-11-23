import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { getDict, INTL_LOCALE, type Locale } from "@/i18n";
import { getSession } from "@/lib/guard";
import { db } from "@/db";
import { orders, payments, settings, paymentDocuments, rfqItems, rfqs } from "@/db/schema";
import { formatMinor } from "@/lib/money";
import { uploadProofAction } from "@/lib/actions/account";
import { SubmitButton } from "@/components/cart/submit-button";

export const dynamic = "force-dynamic";

export default async function OrderDetail({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale: raw, id } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  const t = getDict(locale);
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const orderId = Number(id);
  const [order] = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, session.user.id))).limit(1);
  if (!order) notFound();
  const [payment] = await db.select().from(payments).where(eq(payments.orderId, order.id)).limit(1);
  const docs = payment ? await db.select().from(paymentDocuments).where(eq(paymentDocuments.paymentId, payment.id)) : [];
  const bankRows = await db.select().from(settings).where(eq(settings.group, "bank"));
  const bank = Object.fromEntries(bankRows.map((r) => [r.key, r.value]));
  const rfq = order.rfqId ? (await db.select().from(rfqs).where(eq(rfqs.id, order.rfqId)).limit(1))[0] : undefined;
  const items = rfq ? await db.select().from(rfqItems).where(eq(rfqItems.rfqId, rfq.id)) : [];
  const intl = INTL_LOCALE[locale];
  const payStatus = payment ? t.status.payment[payment.status as keyof typeof t.status.payment] : "—";
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
      <Link href={`/${locale}/account`} className="text-xs font-bold text-brand hover:underline">← {t.acct.orders}</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="tnum text-2xl font-extrabold text-text" dir="ltr">{order.number}</h1>
        <div className="flex items-center gap-2">
          <Link href={`/${locale}/account/orders/${order.id}/invoice`} className="cursor-pointer rounded-md border border-border px-4 py-1.5 text-xs font-bold text-muted hover:text-text">{t.acct.invoice}</Link>
          <span className="rounded-full bg-brand-subtle px-4 py-1.5 text-xs font-bold text-brand">{t.status.order[order.status as keyof typeof t.status.order]}</span>
        </div>
      </div>
      {sp.ok === "proof" && <p role="status" className="mt-4 rounded-md border border-success/40 bg-success/10 px-4 py-2 text-sm font-semibold text-success">{t.acct.proof_sent}</p>}
      {sp.err && <p role="alert" className="mt-4 rounded-md border border-error/40 bg-error/10 px-4 py-2 text-sm font-semibold text-error">{sp.err}</p>}
      <section className="mt-6 overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border p-4 text-sm font-bold text-muted">{t.acct.status}</div>
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-4 p-4 text-sm">
              <span><span className="font-semibold text-text">{item.nameSnapshot}</span><span className="tnum ms-2 text-muted">× {Number(item.quantity)} {item.unit}</span></span>
              <span className="tnum text-muted">{item.lineTotalMinor != null ? formatMinor(item.lineTotalMinor, order.currency, intl) : t.prod.quote_only}</span>
            </li>
          ))}
          <li className="flex items-baseline justify-between gap-4 p-4 text-sm font-extrabold"><span>{t.cart.total}</span><span className="tnum text-brand">{formatMinor(order.totalMinor, order.currency, intl)}</span></li>
        </ul>
      </section>
      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="font-bold text-text">{t.admin.bank}</h2>
          <dl className="mt-3 space-y-1.5 text-sm" dir="auto">
            {bank["bank.name"] ? <div><dt className="text-xs text-muted">{locale === "fa" ? "بانک" : "Bank"}</dt><dd className="font-semibold">{bank["bank.name"]}</dd></div> : null}
            {bank["bank.holder"] ? <div><dt className="text-xs text-muted">{locale === "fa" ? "به نام" : "Account holder"}</dt><dd className="font-semibold">{bank["bank.holder"]}</dd></div> : null}
            {bank["bank.iban"] ? <div><dt className="text-xs text-muted">IBAN / شبا</dt><dd className="tnum font-semibold" dir="ltr">{bank["bank.iban"]}</dd></div> : null}
            {bank["bank.note"] ? <div><dt className="text-xs text-muted">{t.admin.note}</dt><dd>{bank["bank.note"]}</dd></div> : null}
            {!bank["bank.iban"] && <p className="text-xs text-muted">{locale === "fa" ? "اطلاعات بانکی توسط مدیریت تنظیم می‌شود." : "Bank details are configured by the administrator."}</p>}
          </dl>
          <p className="mt-4 text-xs text-muted">{locale === "fa" ? "مبلغ نهایی پس از تأیید مالی قطعی می‌شود." : "The amount is final once finance verifies your transfer."}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="font-bold text-text">{t.acct.upload_proof}</h2>
          <p className="mt-1 text-xs text-muted">{t.acct.status}: <span className="font-semibold text-brand">{payStatus}</span></p>
          {payment && ["awaiting_transfer", "rejected", "proof_submitted", "under_verification", "partially_paid"].includes(payment.status) ? (
            <form action={uploadProofAction} encType="multipart/form-data" className="mt-4 space-y-3">
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="orderId" value={order.id} />
              <input name="file" type="file" required accept=".jpg,.jpeg,.png,.pdf" aria-label="Payment proof"
                className="block w-full cursor-pointer text-xs text-muted file:me-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-brand file:px-4 file:py-2 file:text-xs file:font-bold file:text-brand-fg" />
              <SubmitButton label={t.acct.upload_proof} />
            </form>
          ) : (
            <p className="mt-4 text-sm font-semibold text-success">{payment?.status === "verified" ? t.status.payment.verified : payStatus}</p>
          )}
          {docs.length > 0 && (
            <ul className="mt-4 space-y-1 text-[11px] text-muted">
              {docs.map((d) => <li key={d.id} dir="ltr" className="tnum">🧾 {d.originalName} ({Math.round(d.sizeBytes / 1024)} KB)</li>)}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
