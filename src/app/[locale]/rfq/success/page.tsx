import { SalesCall } from "@/components/shared/sales-call";
import { salesCopy } from "@/i18n/sales";
import { getSession } from "@/lib/guard";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getDict, type Locale } from "@/i18n";
import { validRfqReceipt } from "@/lib/rfq-receipt";
export const metadata: Metadata = { robots: { index: false } };
export default async function RfqSuccess({ params, searchParams }: PageProps<"/[locale]/rfq/success">) {
  const { locale: raw } = await params;
  const { n, receipt } = await searchParams;
  const locale = raw as Locale;
  const t = getDict(locale);
  if (!validRfqReceipt(n, receipt)) redirect(`/${locale}/cart`);
  return (
    <div className="store-container store-page">
      <section className="store-panel store-empty mx-auto max-w-xl">
        <CheckCircle2 size={38} strokeWidth={1.6} className="mx-auto text-success" aria-hidden="true" />
        <h1 className="store-heading mt-4">{t.cart.success_t}</h1>
        <p className="mt-2 text-muted">{t.cart.success_d}</p>
        <p className="store-chip tnum mt-4">
          <bdi dir="ltr">{n}</bdi>
        </p>
        <p className="mt-5 text-sm text-muted">{salesCopy[locale].follow}</p>
        <SalesCall locale={locale} />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/${locale}/catalog`} className="store-button">
            {t.cat.title}
          </Link>
          {(await getSession()) && (
            <Link href={`/${locale}/account`} className="store-button store-button--secondary">
              {t.nav.account}
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
