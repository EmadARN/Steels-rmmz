import type { Metadata } from "next";
import { DEFAULT_LOCALE, getDict, isLocale, type Locale } from "@/i18n";
import { ForgotForm } from "@/components/auth/forgot-form";
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/forgot-password">): Promise<Metadata> {
  return { title: getDict((await params).locale as Locale)?.auth.forgot_title, robots: { index: false } };
}
export default async function ForgotPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : DEFAULT_LOCALE) as Locale;
  return (
    <div className="store-container store-page">
      <ForgotForm locale={locale} t={getDict(locale).auth} />
    </div>
  );
}
