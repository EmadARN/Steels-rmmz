import { customCopy } from "@/i18n/custom";
import { brandName } from "@/lib/brand";
import Link from "next/link";
import { ArrowUpRight, ClipboardList, User } from "lucide-react";
import { Logo } from "./logo";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";
import { HeaderSearch } from "./header-search";
import { readCart } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/guard";
import { getDict, type Locale } from "@/i18n";
import { getCategories } from "@/lib/catalog";
import { localizedName } from "@/i18n/content";

export async function Header({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [settings, cart, session, cats] = await Promise.all([
    getSettings(),
    readCart(),
    getSession(),
    getCategories().catch(() => []),
  ]);
  const cartCount = cart.length;
  const cartCountLabel = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 3,
    useGrouping: false,
  }).format(cartCount);
  const prefix = `/${locale}`;
  const navItems = [
    { href: prefix, label: t.nav.home },
    { href: `${prefix}/catalog`, label: t.nav.catalog },
    { href: `${prefix}/custom-order`, label: customCopy[locale].link },
    { href: `${prefix}/about`, label: t.nav.about },
    { href: `${prefix}/contact`, label: t.nav.contact },
  ];
  const categoryItems = cats.map((category) => ({
    href: `${prefix}/catalog?category=${category.slug}`,
    label: localizedName(locale, category),
  }));
  const company = brandName(locale, settings["company.name"]);
  return (
    <header className="site-header">
      <div className="store-container site-header-main">
        <MobileNav
          items={navItems}
          categories={categoryItems}
          categoriesLabel={t.storefront.categories}
          label={t.site.menu}
          closeLabel={t.site.close}
        >
          <LocaleSwitcher label={t.storefront.language} />
        </MobileNav>
        <Link
          href={prefix}
          prefetch={false}
          className="site-header-brand min-w-0 justify-self-start rounded-sm"
        >
          <Logo name={company} />
        </Link>
        <nav aria-label={t.site.menu} className="hidden justify-self-center lg:block">
          <NavLinks items={navItems} />
        </nav>
        <div className="site-header-actions">
          <div className="site-header-locales hidden lg:block">
            <LocaleSwitcher label={t.storefront.language} />
          </div>
          <HeaderSearch
            action={`${prefix}/catalog`}
            label={t.cat.search}
            placeholder={t.storefront.search}
            closeLabel={t.site.close}
            categories={categoryItems}
            categoriesLabel={t.storefront.categories}
          />
          {session && (
            <Link
              href={`${prefix}/account`}
              prefetch={false}
              className="site-header-icon"
              aria-label={t.nav.account}
            >
              <User size={18} aria-hidden="true" />
            </Link>
          )}
          <Link href={`${prefix}/cart`} prefetch={false} className="site-header-cart">
            <ClipboardList size={17} className="lg:hidden" aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">{t.cart.title}</span>
            {cartCount > 0 && (
              <span className="store-chip tnum" dir="ltr">
                {cartCountLabel}
              </span>
            )}
            <ArrowUpRight size={16} className="hidden rtl:-scale-x-100 lg:block" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
