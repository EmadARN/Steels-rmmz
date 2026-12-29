import Link from "next/link";
import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { getDict, INTL_LOCALE, type Locale } from "@/i18n";
import { getSession } from "@/lib/guard";
import { db } from "@/db";
import { rfqs, orders } from "@/db/schema";
import { formatMinor } from "@/lib/money";
import { acceptQuotationAction } from "@/lib/actions/account";
import { SignOutButton } from "@/components/account/sign-out-button";
import { SubmitButton } from "@/components/cart/submit-button";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";

export const dynamic = "force-dynamic";

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  const t = getDict(locale);
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const uid = session.user.id;
  const [myRfqs, myOrders] = await Promise.all([
    db.select().from(rfqs).where(eq(rfqs.userId, uid)).orderBy(desc(rfqs.createdAt)).limit(20),
    db.select().from(orders).where(eq(orders.userId, uid)).orderBy(desc(orders.createdAt)).limit(20),
  ]);
  const intl = INTL_LOCALE[locale];
  const dates = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeZone: "UTC" });
  return (
    <div className="store-container store-page">
      <Breadcrumbs
        label={t.storefront.breadcrumb}
        items={[{ label: t.nav.home, href: `/${locale}` }, { label: t.acct.title }]}
      />
      <div className="store-page-heading flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="store-heading">{t.acct.title}</h1>
          <p className="store-meta mt-2 break-words">
            <bdi>{session.user.name}</bdi> · <bdi dir="ltr">{session.user.email}</bdi>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/${locale}/account/settings`} className="store-button store-button--secondary">
            {t.acct.settings}
          </Link>
          <SignOutButton label={t.auth.signout} locale={locale} errorLabel={t.storefront.actionFailed} />
        </div>
      </div>
      {sp.ok === "accepted" && (
        <p role="status" className="store-status store-status--success mt-4">
          {t.storefront.quoteAccepted}
        </p>
      )}
      {sp.err && (
        <p role="alert" className="store-status store-status--error mt-4">
          {sp.err === "expired" ? t.storefront.quotationExpired : t.storefront.actionFailed}
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="mt-8" aria-labelledby="rfqs">
          <h2 id="rfqs" className="store-subheading">
            {t.acct.rfqs}
          </h2>
          {myRfqs.length === 0 ? (
            <p className="store-panel store-meta mt-3 p-5">{t.acct.none}</p>
          ) : (
            <ul className="store-panel mt-3 divide-y divide-border">
              {myRfqs.map((r) => (
                <li key={r.id} className="space-y-3 p-4 text-sm sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <bdi className="tnum font-bold" dir="ltr">
                      {r.number}
                    </bdi>
                    <span className="store-chip">{t.status.rfq[r.status]}</span>
                  </div>
                  <p className="store-meta tnum">
                    {dates.format(r.createdAt)} ·{" "}
                    {r.status === "submitted" || r.status === "under_review"
                      ? t.prod.quote_only
                      : formatMinor(r.totalMinor, r.currency, intl)}
                  </p>
                  {r.validUntil && r.status === "issued" && (
                    <p className="store-meta">
                      {t.storefront.quoteValidity} <bdi>{dates.format(r.validUntil)}</bdi>
                    </p>
                  )}
                  {r.status === "issued" && (
                    <form action={acceptQuotationAction} className="ms-auto">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="rfqId" value={r.id} />
                      <SubmitButton label={t.acct.accept} className="w-full sm:w-auto" />
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="mt-8" aria-labelledby="orders">
          <h2 id="orders" className="store-subheading">
            {t.acct.orders}
          </h2>
          {myOrders.length === 0 ? (
            <p className="store-panel store-meta mt-3 p-5">{t.acct.none}</p>
          ) : (
            <ul className="store-panel mt-3 divide-y divide-border">
              {myOrders.map((o) => (
                <li key={o.id} className="space-y-2 p-4 text-sm sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/${locale}/account/orders/${o.id}`} className="store-link tnum">
                      <bdi dir="ltr">{o.number}</bdi>
                    </Link>
                    <span className="store-chip">{t.status.order[o.status]}</span>
                  </div>
                  <p className="store-meta tnum">
                    {dates.format(o.createdAt)} · {formatMinor(o.totalMinor, o.currency, intl)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
