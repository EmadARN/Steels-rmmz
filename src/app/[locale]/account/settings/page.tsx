import Link from "next/link";
import { redirect } from "next/navigation";
import { getDict, isLocale, type Locale } from "@/i18n";
import { getSession } from "@/lib/guard";
import { PasswordForm } from "@/components/account/password-form";

export const dynamic = "force-dynamic";

export default async function AccountSettings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : "en") as Locale;
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const t = getDict(locale);
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
      <Link href={`/${locale}/account`} className="text-xs font-semibold text-brand hover:underline">← {t.acct.title}</Link>
      <h1 className="mt-2 text-2xl font-extrabold text-text">{t.auth.account_settings}</h1>
      <dl className="mt-6 grid gap-2 rounded-xl border border-border bg-surface p-5 text-sm sm:grid-cols-2">
        <div><dt className="text-[11px] font-bold uppercase text-muted">{t.auth.name}</dt><dd className="font-semibold text-text">{session.user.name}</dd></div>
        <div><dt className="text-[11px] font-bold uppercase text-muted">{t.auth.email}</dt><dd className="font-semibold text-text" dir="ltr">{session.user.email}</dd></div>
      </dl>
      <PasswordForm t={t} />
    </div>
  );
}
