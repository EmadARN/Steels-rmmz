import { requirePermission } from "@/lib/guard";
import { count, eq, gte, sum, desc, and, sql } from "drizzle-orm";
import { getDict, type Locale } from "@/i18n";
import { db } from "@/db";
import { orders, rfqs, payments, products, user, auditEvents } from "@/db/schema";
import { formatMinor } from "@/lib/money";
import { salesCopy } from "@/i18n/sales";
import { INTL_LOCALE } from "@/i18n";

export const dynamic = "force-dynamic";

export default async function AdminOverview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  if (!(await requirePermission("dashboard.view")).ok)
    return <p role="alert">{getDict(locale).admin.forbidden}</p>;
  const t = getDict(locale);
  const intl = INTL_LOCALE[locale];
  const labels = salesCopy[locale];
  const [awaiting, openRfqs, toVerify, rev30, productCount, userCount, recent, [cohort]] = await Promise.all([
    db.select({ n: count() }).from(orders).where(eq(orders.status, "awaiting_review")),
    db.select({ n: count() }).from(rfqs).where(eq(rfqs.status, "submitted")),
    db.select({ n: count() }).from(payments).where(eq(payments.status, "proof_submitted")),
    db
      .select({ s: sum(payments.amountMinor) })
      .from(payments)
      .where(and(gte(payments.verifiedAt, sql`now() - interval '30 days'`), eq(payments.status, "verified"))),
    db.select({ n: count() }).from(products),
    db.select({ n: count() }).from(user),
    db.select().from(auditEvents).orderBy(desc(auditEvents.createdAt)).limit(8),
    db
      .select({
        total: sql<number>`count(distinct ${rfqs.id})::int`,
        pending: sql<number>`(count(distinct ${rfqs.id}) filter (where ${rfqs.status} = 'submitted'))::int`,
        converted: sql<number>`count(distinct ${orders.rfqId})::int`,
      })
      .from(rfqs)
      .leftJoin(orders, and(eq(orders.rfqId, rfqs.id), sql`${orders.status} not in ('cancelled', 'draft')`))
      .where(and(gte(rfqs.createdAt, sql`now() - interval '30 days'`), sql`${rfqs.status} <> 'draft'`)),
  ]);
  const funnel = [
    [labels.received, cohort.total.toLocaleString(intl)],
    [labels.pending, cohort.pending.toLocaleString(intl)],
    [labels.converted, cohort.converted.toLocaleString(intl)],
    [
      labels.rate,
      cohort.total
        ? new Intl.NumberFormat(intl, { style: "percent", maximumFractionDigits: 1 }).format(
            cohort.converted / cohort.total,
          )
        : "—",
    ],
  ];
  const cards: Array<[string, string]> = [
    [t.admin.awaiting_review, String(awaiting[0]?.n ?? 0)],
    [t.admin.open_rfqs, String(openRfqs[0]?.n ?? 0)],
    [t.admin.to_verify, String(toVerify[0]?.n ?? 0)],
    [t.admin.verified_sum, formatMinor(Number(rev30[0]?.s ?? 0), "IRR", intl)],
    [t.admin.products_count, String(productCount[0]?.n ?? 0)],
    [t.admin.users_count, String(userCount[0]?.n ?? 0)],
  ];
  return (
    <section aria-labelledby="ov">
      <h1 id="ov" className="text-xl font-extrabold text-text">
        {t.admin.overview}
      </h1>
      <p className="tnum mt-1 text-xs text-muted">
        {new Date().toLocaleDateString(intl, { dateStyle: "long" })}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-surface p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
            <p className="tnum mt-2 text-2xl font-extrabold text-brand">{value}</p>
          </div>
        ))}
      </div>
      <h2 className="mt-8 text-lg font-extrabold text-text">{labels.period}</h2>
      <dl className="mt-3 grid grid-cols-2 gap-4 rounded-xl border border-border bg-surface p-5 lg:grid-cols-4">
        {funnel.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="tnum mt-1 text-xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-8 text-lg font-extrabold text-text">{t.admin.recent}</h2>
      <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface text-sm">
        {recent.length === 0 && <li className="p-4 text-muted">—</li>}
        {recent.map((e) => (
          <li key={e.id} className="flex flex-wrap items-baseline gap-3 p-3">
            <span className="tnum text-[11px] text-muted" dir="ltr">
              {e.createdAt.toISOString().slice(0, 16).replace("T", " ")}
            </span>
            <span className="rounded bg-brand-subtle px-2 py-0.5 text-[11px] font-bold text-brand" dir="ltr">
              {e.action}
            </span>
            <span className="text-muted">
              {e.entity}
              {e.entityId ? ` #${e.entityId}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
