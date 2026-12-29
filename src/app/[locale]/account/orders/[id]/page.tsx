import { unitLabel } from "@/i18n/content";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { getDict, INTL_LOCALE, type Locale } from "@/i18n";
import { getSession } from "@/lib/guard";
import { db } from "@/db";
import { orders, payments, settings, paymentDocuments, rfqItems } from "@/db/schema";
import { formatMinor } from "@/lib/money";
import { uploadProofAction } from "@/lib/actions/account";
import { SubmitButton } from "@/components/cart/submit-button";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";

export const dynamic = "force-dynamic";

export default async function OrderDetail({
  params,
  searchParams,
}: PageProps<"/[locale]/account/orders/[id]">) {
  const { locale: raw, id } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  const t = getDict(locale);
  const account = `/${locale}/account`;
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const orderId = Number(id);
  if (!Number.isSafeInteger(orderId) || orderId < 1 || orderId > 2_147_483_647) notFound();
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, session.user.id)))
    .limit(1);
  if (!order) notFound();
  const [[payment], bankRows, items] = await Promise.all([
    db.select().from(payments).where(eq(payments.orderId, order.id)).limit(1),
    db.select().from(settings).where(eq(settings.group, "bank")),
    order.rfqId ? db.select().from(rfqItems).where(eq(rfqItems.rfqId, order.rfqId)) : [],
  ]);
  const documents = payment
    ? await db.select().from(paymentDocuments).where(eq(paymentDocuments.paymentId, payment.id))
    : [];
  const bank = Object.fromEntries(bankRows.map((row) => [row.key, row.value]));
  const intl = INTL_LOCALE[locale];
  const number = new Intl.NumberFormat(intl, { maximumFractionDigits: 4 });
  const payStatus = payment ? t.status.payment[payment.status] : "—";
  const proofAllowed =
    order.status === "awaiting_payment" &&
    payment &&
    ["awaiting_transfer", "rejected", "proof_submitted", "under_verification", "partially_paid"].includes(
      payment.status,
    );
  const proofError =
    sp.err === "empty"
      ? t.storefront.fileRequired
      : sp.err === "file"
        ? t.storefront.fileInvalid
        : t.storefront.actionFailed;
  const bankDetails = [
    { label: t.storefront.bankName, value: bank["bank.name"] },
    { label: t.storefront.accountHolder, value: bank["bank.holder"] },
    { label: t.storefront.iban, value: bank["bank.iban"], dir: "ltr" },
    { label: t.admin.note, value: bank["bank.note"] },
  ].filter(({ value }) => value);

  return (
    <div className="store-container store-page">
      <Breadcrumbs
        label={t.storefront.breadcrumb}
        items={[{ label: t.acct.title, href: account }, { label: order.number }]}
      />
      <div className="store-page-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="store-heading tnum">
            <bdi dir="ltr">{order.number}</bdi>
          </h1>
          <p className="store-meta mt-2">
            {new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeZone: "UTC" }).format(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="store-chip">{t.status.order[order.status]}</span>
          <Link
            href={`${account}/orders/${order.id}/invoice`}
            className="store-button store-button--secondary"
          >
            {t.acct.invoice}
          </Link>
        </div>
      </div>
      {sp.ok === "proof" && (
        <p role="status" className="store-status store-status--success mt-4">
          {t.acct.proof_sent}
        </p>
      )}
      {sp.err && (
        <p role="alert" className="store-status store-status--error mt-4">
          {proofError}
        </p>
      )}
      <section aria-labelledby="order-items" className="store-panel mt-6">
        <h2 id="order-items" className="store-subheading border-b border-border p-4 sm:p-5">
          {t.storefront.requestDetails}
        </h2>
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="grid gap-2 p-4 text-sm sm:grid-cols-[1fr_auto] sm:p-5">
              <div className="min-w-0 break-words">
                <p className="font-semibold">
                  <bdi>{item.nameSnapshot}</bdi>
                </p>
                <p className="store-meta tnum">
                  <bdi dir="ltr">{item.skuSnapshot}</bdi> ·{" "}
                  <bdi>
                    {number.format(Number(item.quantity))} {unitLabel(item.unit, locale)}
                  </bdi>
                </p>
              </div>
              <span className="tnum font-semibold sm:text-end">
                {item.lineTotalMinor != null
                  ? formatMinor(item.lineTotalMinor, order.currency, intl)
                  : t.prod.quote_only}
              </span>
            </li>
          ))}
          <li className="flex flex-wrap justify-between gap-3 p-4 text-sm font-extrabold sm:p-5">
            <span>{t.acct.total}</span>
            <span className="tnum text-brand">{formatMinor(order.totalMinor, order.currency, intl)}</span>
          </li>
        </ul>
      </section>
      <div className="mt-6 grid items-start gap-5 md:grid-cols-2">
        <section className="store-panel p-5">
          <h2 className="store-subheading">{t.admin.bank}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            {bankDetails.map(({ label, value, dir }) => (
              <div key={label}>
                <dt className="store-label">{label}</dt>
                <dd className="tnum break-words">
                  <bdi dir={dir}>{value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
          {!bank["bank.iban"] && <p className="store-meta mt-2">{t.storefront.bankPending}</p>}
          <p className="store-meta mt-3">{t.storefront.verifiedAmount}</p>
        </section>
        <section className="store-panel p-5">
          <h2 className="store-subheading">{t.acct.upload_proof}</h2>
          <p className="store-meta mt-2">
            {t.acct.status} <span className="store-chip">{payStatus}</span>
          </p>
          {proofAllowed && (
            <form action={uploadProofAction} className="mt-4 space-y-3">
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="orderId" value={order.id} />
              <div>
                <label htmlFor="payment-file" className="store-label">
                  {t.storefront.paymentProofTypes}
                </label>
                <input
                  id="payment-file"
                  name="file"
                  type="file"
                  required
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="store-field cursor-pointer file:me-3 file:cursor-pointer file:font-semibold file:text-brand"
                />
              </div>
              <SubmitButton label={t.acct.upload_proof} />
            </form>
          )}
          {documents.length > 0 && (
            <ul className="store-meta mt-4 space-y-2">
              {documents.map((item) => (
                <li key={item.id} className="tnum break-words">
                  <bdi>{item.originalName}</bdi>{" "}
                  <bdi dir="ltr">({number.format(Math.round(item.sizeBytes / 1024))} KB)</bdi>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
