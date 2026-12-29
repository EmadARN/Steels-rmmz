import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, getDict, isLocale, type Locale } from "@/i18n";
import { getSession } from "@/lib/guard";
import { PasswordForm } from "@/components/account/password-form";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";

export const dynamic = "force-dynamic";

export default async function AccountSettings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : DEFAULT_LOCALE) as Locale;
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const t = getDict(locale);
  return (
    <div className="store-container store-page">
      <Breadcrumbs
        label={t.storefront.breadcrumb}
        items={[{ label: t.acct.title, href: `/${locale}/account` }, { label: t.auth.account_settings }]}
      />
      <div className="store-page-heading">
        <h1 className="store-heading">{t.auth.account_settings}</h1>
      </div>
      <div className="mt-6 grid max-w-4xl items-start gap-5 lg:grid-cols-2">
        <dl className="store-panel space-y-4 p-5">
          <div>
            <dt className="store-label">{t.auth.name}</dt>
            <dd className="break-words">
              <bdi>{session.user.name}</bdi>
            </dd>
          </div>
          <div>
            <dt className="store-label">{t.auth.email}</dt>
            <dd className="break-words">
              <bdi dir="ltr">{session.user.email}</bdi>
            </dd>
          </div>
        </dl>
        <PasswordForm t={t.auth} />
      </div>
    </div>
  );
}
