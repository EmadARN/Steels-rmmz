import { getDict, type Locale } from "@/i18n";
import { AuthForm } from "@/components/auth/auth-form";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: PageProps<"/[locale]/register">): Promise<Metadata> {
  return { title: getDict((await params).locale as Locale)?.auth.signup, robots: { index: false } };
}
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  return (
    <div className="store-container store-page">
      <AuthForm mode="signup" locale={locale} t={getDict(locale).auth} />
    </div>
  );
}
