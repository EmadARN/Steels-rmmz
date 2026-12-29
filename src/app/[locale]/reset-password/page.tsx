import type { Metadata } from "next";
import { DEFAULT_LOCALE, getDict, isLocale, type Locale } from "@/i18n";
import { ResetForm } from "@/components/auth/reset-form";
export async function generateMetadata({ params }: PageProps<"/[locale]/reset-password">): Promise<Metadata> {
  return { title: getDict((await params).locale as Locale)?.auth.reset_title, robots: { index: false } };
}
export default async function ResetPage({ params, searchParams }: PageProps<"/[locale]/reset-password">) {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : DEFAULT_LOCALE) as Locale;
  const { token } = await searchParams;
  const t = getDict(locale).auth;
  return (
    <div className="store-container store-page">
      <section className="store-panel store-auth space-y-4" aria-labelledby="reset-title">
        <h1 id="reset-title" className="store-heading">
          {t.reset_title}
        </h1>
        <ResetForm token={typeof token === "string" ? token : ""} locale={locale} t={t} />
      </section>
    </div>
  );
}
