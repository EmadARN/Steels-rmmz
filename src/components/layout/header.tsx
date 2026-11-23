import Link from "next/link";
import { ShoppingCart, User } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { readCart } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/guard";
import { getDict, type Locale } from "@/i18n";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { asc, eq } from "drizzle-orm";

export async function Header({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [settings, cart, session, cats] = await Promise.all([
    getSettings(), readCart(), getSession(),
    db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.sort)).catch(() => []),
  ]);
  const cartCount = cart.reduce((a, i) => a + i.qty, 0);
  const prefix = `/${locale}`;
  const navItems = [
    { href: prefix, label: t.nav.home },
    { href: `${prefix}/catalog`, label: t.nav.catalog },
    { href: `${prefix}/about`, label: t.nav.about },
    { href: `${prefix}/contact`, label: t.nav.contact },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur relative">
      <div className="hidden md:flex items-center justify-between border-b border-border px-6 h-9 text-[11px] text-muted max-w-7xl mx-auto">
        <div className="flex items-center gap-4">
          {settings["contact.email"] ? <span>{settings["contact.email"]}</span> : null}
          {settings["contact.phone"] ? <span>{settings["contact.phone"]}</span> : null}
        </div>
        <div className="flex items-center gap-3">
          <LocaleSwitcher />
          <ThemeToggle label={t.site.theme_toggle} />
        </div>
      </div>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <MobileNav items={navItems} label={t.site.menu} closeLabel={settings["company.name"] ?? ""} />
        <Link href={prefix} className="cursor-pointer shrink-0" aria-label={settings["company.name"] ?? "Home"}>
          <Logo name={settings["company.name"] ?? "Industrial B2B Steel"} />
        </Link>
        <form action={`${prefix}/catalog`} method="get" className="hidden sm:flex flex-1 max-w-2xl mx-auto" role="search">
          <label htmlFor="q" className="sr-only">{t.nav.search_placeholder}</label>
          <input id="q" name="q" type="search" placeholder={t.nav.search_placeholder} className="h-11 w-full rounded-s-md border border-border bg-bg px-4 text-sm outline-none focus:border-brand" />
          <button type="submit" className="h-11 cursor-pointer rounded-e-md bg-brand px-4 font-semibold text-brand-fg hover:bg-brand-hover">{t.cat.search}</button>
        </form>
        <div className="ms-auto flex items-center gap-1.5">
          <Link href={`${prefix}/cart`} className="relative cursor-pointer rounded-md border border-border p-2.5 text-text hover:border-brand" aria-label={t.nav.cart}>
            <ShoppingCart size={18} strokeWidth={1.8} aria-hidden="true" />
            {cartCount > 0 && <span className="tnum absolute -top-1.5 -end-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-fg">{cartCount}</span>}
          </Link>
          <Link href={session ? `${prefix}/account` : `${prefix}/login`} className="cursor-pointer rounded-md border border-border p-2.5 text-text hover:border-brand" aria-label={session ? t.nav.account : t.nav.signin}>
            <User size={18} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 pb-3 sm:hidden">
        <form action={`${prefix}/catalog`} method="get" role="search">
          <input name="q" type="search" placeholder={t.nav.search_placeholder} aria-label={t.cat.search} className="h-11 w-full rounded-md border border-border bg-bg px-4 text-sm outline-none focus:border-brand" />
        </form>
      </div>
      <nav aria-label={t.nav.catalog} className="hidden md:block border-t border-border">
        <ul className="mx-auto flex max-w-7xl gap-6 px-6 h-11 items-center text-[13px] font-medium">
          {navItems.slice(1).map((i) => <li key={i.href}><Link href={i.href} className="cursor-pointer text-muted hover:text-brand">{i.label}</Link></li>)}
          {cats.map((c) => (
            <li key={c.id}><Link href={`${prefix}/catalog?category=${c.slug}`} className="cursor-pointer text-muted hover:text-brand">{locale === "fa" ? c.nameFa : locale === "zh-CN" ? c.nameZh : c.nameEn}</Link></li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
