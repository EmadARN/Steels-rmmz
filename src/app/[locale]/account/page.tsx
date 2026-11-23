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

export const dynamic = "force-dynamic";

export default async function AccountPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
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
  const okBanner = sp.ok === "accepted" ? t.acct.accept : null;
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text">{t.acct.title}</h1>
          <p className="mt-1 text-sm text-muted">{session.user.name} — <span dir="ltr">{session.user.email}</span></p>
        </div>
        <div className="flex items-center gap-3">
          <Link href={`/${locale}/account/settings`} className="cursor-pointer rounded-md border border-border px-4 py-2 text-xs font-semibold text-muted hover:text-text">{t.acct.settings}</Link>
          <SignOutButton label={t.auth.signout} />
        </div>
      </div>
      {okBanner && <p role="status" className="mt-4 rounded-md border border-success/40 bg-success/10 px-4 py-2 text-sm font-semibold text-success">{t.acct.status}: OK</p>}
      {sp.err && <p role="alert" className="mt-4 rounded-md border border-error/40 bg-error/10 px-4 py-2 text-sm font-semibold text-error">{sp.err}</p>}
      <section className="mt-8" aria-labelledby="rfqs">
        <h2 id="rfqs" className="text-lg font-extrabold text-text">{t.acct.rfqs}</h2>
        {myRfqs.length === 0 ? <p className="mt-2 text-sm text-muted">{t.acct.none}</p> : (
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {myRfqs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <span className="tnum font-bold text-brand" dir="ltr">{r.number}</span>
                <span className="rounded-full bg-brand-subtle px-3 py-1 text-[11px] font-bold text-brand">{t.status.rfq[r.status as keyof typeof t.status.rfq]}</span>
                <span className="tnum text-muted">{formatMinor(r.totalMinor, r.currency, intl)}</span>
                {r.status === "issued" && (
                  <form action={acceptQuotationAction} className="ms-auto">
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="rfqId" value={r.id} />
                    <button type="submit" className="cursor-pointer rounded-md bg-brand px-4 py-2 text-xs font-bold text-brand-fg hover:bg-brand-hover">{t.acct.accept}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mt-8" aria-labelledby="orders">
        <h2 id="orders" className="text-lg font-extrabold text-text">{t.acct.orders}</h2>
        {myOrders.length === 0 ? <p className="mt-2 text-sm text-muted">{t.acct.none}</p> : (
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {myOrders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <Link href={`/${locale}/account/orders/${o.id}`} className="tnum cursor-pointer font-bold text-brand hover:underline" dir="ltr">{o.number}</Link>
                <span className="rounded-full bg-brand-subtle px-3 py-1 text-[11px] font-bold text-brand">{t.status.order[o.status as keyof typeof t.status.order]}</span>
                <span className="tnum text-muted">{formatMinor(o.totalMinor, o.currency, intl)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
