import { getDict, type Locale } from "@/i18n";
import { AuthForm } from "@/components/auth/auth-form";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  return (
    <div className="mx-auto flex max-w-7xl justify-center px-4 py-14">
      <AuthForm mode="signin" locale={locale} t={getDict(locale)} />
    </div>
  );
}
