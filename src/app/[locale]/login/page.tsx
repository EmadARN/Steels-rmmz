import { getDict, type Locale } from "@/i18n";
import { AuthForm } from "@/components/auth/auth-form";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  return { title: getDict((await params).locale as Locale)?.auth.signin, robots: { index: false } };
}
export default async function Page({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  return (
    <div className="store-container store-page">
      <AuthForm
        admin={(await searchParams).panel === "1"}
        mode="signin"
        locale={locale}
        t={getDict(locale).auth}
      />
    </div>
  );
}
