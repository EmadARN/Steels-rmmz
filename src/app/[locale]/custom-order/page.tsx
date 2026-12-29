import { SalesCall } from "@/components/shared/sales-call";
import { salesCopy } from "@/i18n/sales";
import { experience } from "@/i18n/experience";
import { productFamilies, type ProductFamily } from "@/lib/product-families";
import { randomUUID } from "node:crypto";
import { SteelMotion } from "@/components/shared/steel-motion";
import Link from "next/link";
import { RfqForm } from "@/components/cart/rfq-form";
import { DEFAULT_LOCALE, getDict, LOCALES, type Locale } from "@/i18n";
import { customCopy } from "@/i18n/custom";
import { getSession } from "@/lib/guard";

export async function generateMetadata({ params }: PageProps<"/[locale]/custom-order">) {
  const locale = (await params).locale as Locale;
  const copy = customCopy[locale];
  return {
    title: copy.title,
    description: copy.intro,
    alternates: {
      canonical: `/${locale}/custom-order`,
      languages: Object.fromEntries([
        ...LOCALES.map((code) => [code, `/${code}/custom-order`]),
        ["x-default", `/${DEFAULT_LOCALE}/custom-order`],
      ]),
    },
  };
}

export default async function CustomOrder({ params, searchParams }: PageProps<"/[locale]/custom-order">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const copy = customCopy[locale];
  const [session, { family }] = await Promise.all([getSession(), searchParams]);
  const material =
    typeof family === "string" && Object.hasOwn(productFamilies, family)
      ? experience[locale].families[family as ProductFamily].name
      : undefined;
  return (
    <div className="store-container store-page custom-page grid items-start gap-6 lg:grid-cols-[.85fr_1.15fr] lg:gap-12">
      <section className="min-w-0 lg:sticky lg:top-28">
        <h1 className="store-heading">{copy.title}</h1>
        <p className="mt-4 max-w-prose leading-8 text-muted">{copy.intro}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 max-sm:[&_.sales-call_bdi]:hidden">
          <a href="#rfq-heading" className="store-button lg:hidden">
            {salesCopy[locale].start}
          </a>
          <SalesCall locale={locale} />
        </div>
        <SteelMotion variant="custom" />
        <Link href={`/${locale}/catalog`} className="store-link mt-3 inline-flex min-h-11 items-center">
          {t.hero.cta_primary}
        </Link>
      </section>
      <RfqForm
        custom
        locale={locale}
        requestKey={randomUUID()}
        t={t.cart}
        defaults={{ material, name: session?.user.name, email: session?.user.email }}
      />
    </div>
  );
}
