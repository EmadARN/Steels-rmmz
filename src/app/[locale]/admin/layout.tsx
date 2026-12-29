import Link from "next/link";
import { redirect } from "next/navigation";
import { getDict, type Locale } from "@/i18n";
import { getSession, getPermissionKeys } from "@/lib/guard";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export const dynamic = "force-dynamic";

const NAV: Array<{
  href: string;
  key:
    | "overview"
    | "products"
    | "categories"
    | "orders"
    | "quotes"
    | "payments"
    | "customers"
    | "contacts"
    | "users"
    | "seo"
    | "settings";
  perm: string;
}> = [
  { href: "", key: "overview", perm: "dashboard.view" },
  { href: "/products", key: "products", perm: "products.view" },
  { href: "/categories", key: "categories", perm: "products.view" },
  { href: "/orders", key: "orders", perm: "orders.view" },
  { href: "/quotes", key: "quotes", perm: "orders.view" },
  { href: "/payments", key: "payments", perm: "payments.verify" },
  { href: "/customers", key: "customers", perm: "users.manage" },
  { href: "/contacts", key: "contacts", perm: "contacts.view" },
  { href: "/users", key: "users", perm: "users.manage" },
  { href: "/seo", key: "seo", perm: "seo.manage" },
  { href: "/settings", key: "settings", perm: "settings.manage" },
];

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  const t = getDict(locale);
  const session = await getSession();
  if (!session) redirect(`/${locale}/login?panel=1`);
  const keys = await getPermissionKeys(session.user.id);
  const items = NAV.filter((n) => keys.has(n.perm));
  const base = `/${locale}/admin`;
  return (
    <div id="admin-workspace" className="admin-workspace mx-auto max-w-7xl bg-bg px-4 py-6 text-text sm:px-6">
      <div className="flex flex-col gap-6 md:flex-row">
        <aside className="md:w-56 shrink-0">
          <div className="flex items-center justify-between gap-2 px-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted">{t.admin.title}</p>
            <ThemeToggle label={t.site.theme_toggle} />
          </div>
          <nav
            aria-label={t.admin.title}
            className="mt-2 flex gap-1 overflow-x-auto pb-2 md:flex-col md:pb-0"
          >
            {items.map((n) => (
              <Link
                key={n.key}
                href={`${base}${n.href}`}
                className="cursor-pointer whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-brand-subtle hover:text-brand"
              >
                {t.admin[n.key]}
              </Link>
            ))}
            <Link
              href={`/${locale}`}
              className="cursor-pointer whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-brand"
            >
              {locale === "fa" ? "→" : "←"} {t.nav.home}
            </Link>
          </nav>
        </aside>
        <div className="min-w-0 flex-1">
          {items.length === 0 ? (
            <p className="rounded-xl border border-border p-8 text-center font-semibold text-error">
              {t.admin.forbidden}
            </p>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
