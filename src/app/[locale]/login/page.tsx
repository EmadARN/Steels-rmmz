import { getDict, type Locale } from "@/i18n";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  return (
    <div className="mx-auto flex max-w-7xl justify-center px-4 py-14">
      <div className="w-full">
        <AuthForm mode="signin" locale={locale} t={getDict(locale)} />
        <p className="mx-auto mt-3 max-w-md text-end"><Link href={`/${locale}/forgot-password`} className="text-xs font-semibold text-brand hover:underline">{getDict(locale).auth.forgot_link}</Link></p>
      </div>
    </div>
  );
}
