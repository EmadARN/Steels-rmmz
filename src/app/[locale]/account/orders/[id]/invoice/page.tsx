import { unitLabel } from "@/i18n/content";
import { brandName } from "@/lib/brand";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { DEFAULT_LOCALE, getDict, INTL_LOCALE, isLocale, type Locale } from "@/i18n";
import { db } from "@/db";
import { orders, rfqItems, rfqs, payments, user } from "@/db/schema";
import { getSession, getPermissionKeys } from "@/lib/guard";
import { getSettings } from "@/lib/settings";
import { formatMinor } from "@/lib/money";
import { PrintButton } from "@/components/account/print-button";

export const dynamic = "force-dynamic";

export default async function ProformaPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  const locale = (isLocale(raw) ? raw : DEFAULT_LOCALE) as Locale;
  const t = getDict(locale);
  const intl = INTL_LOCALE[locale];
  const session = await getSession();
  if (!session) notFound();
  const orderId = Number(id);
  if (!Number.isSafeInteger(orderId) || orderId < 1 || orderId > 2_147_483_647) notFound();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) notFound();
  const keys = await getPermissionKeys(session.user.id);
  const isAdmin = keys.has("orders.view") || keys.has("payments.verify") || keys.has("super_admin");
  if (order.userId !== session.user.id && !isAdmin) notFound();
  const [items, [buyer], [payment], s] = await Promise.all([
    (async () => {
      if (!order.rfqId) return [];
      const rfq = (await db.select({ id: rfqs.id }).from(rfqs).where(eq(rfqs.id, order.rfqId)).limit(1))[0];
      return rfq ? db.select().from(rfqItems).where(eq(rfqItems.rfqId, rfq.id)) : [];
    })(),
    order.userId ? db.select().from(user).where(eq(user.id, order.userId)) : Promise.resolve([]),
    db.select().from(payments).where(eq(payments.orderId, order.id)).limit(1),
    getSettings(),
  ]);
  const company = brandName(locale, s["company.name"]);
  const missing = !s["company.name"] || !s["bank.iban"] || !s["contact.email"];
  const numbers = new Intl.NumberFormat(intl, { maximumFractionDigits: 4 });
  const created = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeZone: "UTC" }).format(
    order.createdAt,
  );
  const money = (minor: number) => formatMinor(minor, order.currency, intl).replace(/\u00a0/g, " ");
  return (
    <div className="store-container store-page max-w-4xl">
      <div className="print:hidden mb-4 flex items-center justify-between gap-3">
        <Link href={`/${locale}/account/orders/${order.id}`} className="store-link tnum">
          <bdi dir="ltr">{order.number}</bdi>
        </Link>
        <PrintButton label={t.storefront.print} />
      </div>
      {missing && (
        <p className="store-status print:hidden mb-4 border border-warning/40 bg-warning/10 text-warning">
          {t.storefront.companySettingsPending}
        </p>
      )}
      <article className="store-panel p-4 sm:p-8 print:rounded-none print:border-0">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-border pb-6">
          <div className="min-w-0 break-words">
            <h1 className="store-heading">{t.acct.invoice}</h1>
            <p className="mt-2 font-bold">
              <bdi>{company}</bdi>
            </p>
            {s["contact.address"] && <p className="store-meta mt-1 max-w-xs">{s["contact.address"]}</p>}
            {s["contact.phone"] && (
              <p className="store-meta tnum">
                <bdi dir="ltr">{s["contact.phone"]}</bdi>
              </p>
            )}
            {s["contact.email"] && (
              <p className="store-meta">
                <bdi dir="ltr">{s["contact.email"]}</bdi>
              </p>
            )}
          </div>
          <div className="sm:text-end">
            <p className="tnum text-xl font-bold">
              <bdi dir="ltr">{order.number}</bdi>
            </p>
            <time className="store-meta tnum" dateTime={order.createdAt.toISOString()}>
              {created}
            </time>
            {payment && (
              <p className="mt-2">
                <span className="store-chip">{t.status.payment[payment.status]}</span>
              </p>
            )}
          </div>
        </div>
        {buyer && (
          <div className="mt-6 min-w-0 break-words text-sm">
            <div>
              <p className="store-label">{t.cart.name}</p>
              <p className="font-semibold">
                <bdi>{buyer.name}</bdi>
              </p>
              <p className="store-meta">
                <bdi dir="ltr">{buyer.email}</bdi>
              </p>
            </div>
          </div>
        )}
        <table className="mt-6 w-full table-fixed border-y border-border text-sm">
          <thead>
            <tr className="border-b border-border bg-bg text-sm text-muted">
              <th scope="col" className="w-[43%] px-2 py-3 text-start sm:w-1/2 sm:px-3">
                {t.nav.catalog}
              </th>
              <th scope="col" className="w-[18%] px-2 py-3 text-start sm:px-3">
                {t.cart.qty}
              </th>
              <th scope="col" className="px-2 py-3 text-end sm:px-3">
                {t.storefront.lineAmount}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((i) => (
              <tr key={i.id}>
                <th scope="row" className="px-2 py-3 text-start font-semibold break-words sm:px-3">
                  <bdi>{i.nameSnapshot}</bdi>
                  <p className="store-meta tnum">
                    <bdi dir="ltr">{i.skuSnapshot}</bdi>
                  </p>
                </th>
                <td className="tnum px-2 py-3 break-words sm:px-3">
                  <bdi>
                    {numbers.format(Number(i.quantity))} {unitLabel(i.unit, locale)}
                  </bdi>
                </td>
                <td className="tnum px-2 py-3 text-end sm:px-3">
                  <bdi>{i.lineTotalMinor != null ? money(i.lineTotalMinor) : "—"}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border">
              <th scope="row" colSpan={2} className="px-2 py-3 text-start font-bold sm:px-3">
                {t.acct.total}
              </th>
              <td className="tnum px-2 py-3 text-end font-bold text-brand sm:px-3">
                <bdi>{money(order.totalMinor)}</bdi>
              </td>
            </tr>
          </tfoot>
        </table>
        <div className="store-panel store-meta mt-6 bg-bg p-4 break-words">
          <p className="font-bold text-text">{t.admin.bank}</p>
          {s["bank.name"] && <p className="mt-1">{s["bank.name"]}</p>}
          {s["bank.holder"] && <p>{s["bank.holder"]}</p>}
          {s["bank.iban"] && (
            <p className="tnum">
              <bdi dir="ltr">{s["bank.iban"]}</bdi>
            </p>
          )}
          {s["bank.note"] && <p className="mt-2">{s["bank.note"]}</p>}
          {!s["bank.iban"] && <p className="mt-1">{t.storefront.bankPending}</p>}
        </div>
      </article>
    </div>
  );
}
