import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDict, INTL_LOCALE, isLocale, type Locale } from "@/i18n";
import { db } from "@/db";
import { orders, rfqItems, rfqs, payments, user } from "@/db/schema";
import { getSession, getPermissionKeys } from "@/lib/guard";
import { getSettings } from "@/lib/settings";
import { formatMinor } from "@/lib/money";
import { PrintButton } from "@/components/account/print-button";

export const dynamic = "force-dynamic";

export default async function ProformaPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  const locale = (isLocale(raw) ? raw : "en") as Locale;
  const t = getDict(locale);
  const intl = INTL_LOCALE[locale];
  const session = await getSession();
  if (!session) notFound();
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) notFound();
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
  const company = s["company.name"] || "Industrial B2B Steel";
  const missing = [!s["company.name"] && "company.name", !s["bank.iban"] && "bank.iban", !s["contact.email"] && "contact.email"].filter(Boolean) as string[];
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="print:hidden mb-4 flex items-center justify-between gap-3">
        <Link href={`/${locale}/account/orders/${order.id}`} className="text-xs font-semibold text-brand hover:underline">← {t.acct.orders}</Link>
        <PrintButton label="Print / PDF" />
      </div>
      {missing.length > 0 && <p className="print:hidden mb-4 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-semibold text-warning">Missing settings: {missing.join(", ")} — set them in /admin/settings before issuing real proformas.</p>}
      <div className="rounded-2xl border border-border bg-surface p-8 print:rounded-none print:border-0">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-border pb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-text">{company}</h1>
            {s["contact.address"] && <p className="mt-1 max-w-xs text-xs text-muted">{s["contact.address"]}</p>}
            {s["contact.phone"] && <p className="tnum text-xs text-muted" dir="ltr">{s["contact.phone"]}</p>}
            {s["contact.email"] && <p className="text-xs text-muted" dir="ltr">{s["contact.email"]}</p>}
          </div>
          <div className="text-end">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted">{t.acct.invoice}</p>
            <p className="tnum mt-1 text-xl font-black text-text" dir="ltr">{order.number}</p>
            <p className="tnum text-xs text-muted">{order.createdAt.toISOString().slice(0, 10)}</p>
            {payment && <p className="mt-2 inline-block rounded-full bg-brand-subtle px-3 py-1 text-[11px] font-bold text-brand">{t.status.payment[payment.status]}</p>}
          </div>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-[11px] font-bold uppercase text-muted">{t.cart.name}</p>
            <p className="font-semibold text-text">{buyer?.name}</p>
            <p className="text-xs text-muted" dir="ltr">{buyer?.email}</p>
          </div>
        </div>
        <table className="mt-6 w-full text-sm">
          <thead><tr className="border-b border-border text-xs text-muted"><th className="py-2 text-start">SKU</th><th className="py-2 text-start">{t.prod.sheet}</th><th className="py-2 text-end">Qty</th><th className="py-2 text-end">{t.admin.amount}</th></tr></thead>
          <tbody className="divide-y divide-border">
            {items.map((i) => (
              <tr key={i.id}>
                <td className="tnum py-2 text-xs" dir="ltr">{i.skuSnapshot}</td>
                <td className="py-2 text-muted">{i.nameSnapshot}</td>
                <td className="tnum py-2 text-end">{Number(i.quantity)} {i.unit}</td>
                <td className="tnum py-2 text-end">{i.lineTotalMinor != null ? formatMinor(i.lineTotalMinor, order.currency, intl) : "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={3} className="py-3 text-end font-extrabold text-text">{t.cart.total}</td><td className="tnum py-3 text-end font-black text-brand">{formatMinor(order.totalMinor, order.currency, intl)}</td></tr></tfoot>
        </table>
        <div className="mt-6 rounded-xl border border-border bg-bg p-4 text-xs text-muted">
          <p className="font-bold text-text">{t.admin.bank}</p>
          {s["bank.name"] && <p className="mt-1">{s["bank.name"]}</p>}
          {s["bank.holder"] && <p>{s["bank.holder"]}</p>}
          {s["bank.iban"] && <p className="tnum" dir="ltr">{s["bank.iban"]}</p>}
          {s["bank.note"] && <p className="mt-2">{s["bank.note"]}</p>}
          {!s["bank.iban"] && <p className="mt-1 italic">Bank details are configured by the administrator.</p>}
        </div>
      </div>
    </div>
  );
}
