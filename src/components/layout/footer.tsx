import Link from "next/link";
import { Logo } from "./logo";
import { getSettings } from "@/lib/settings";
import { getDict, type Locale } from "@/i18n";

export async function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const s = await getSettings();
  const prefix = `/${locale}`;
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-surface text-sm text-muted">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-4">
        <div className="space-y-3">
          <Logo name={s["company.name"] ?? "Industrial B2B Steel"} />
          <p className="max-w-xs">{t.common.demo_note}</p>
        </div>
        <nav aria-label={t.nav.catalog}>
          <p className="mb-2 font-bold text-text">{t.nav.catalog}</p>
          <ul className="space-y-1.5">
            <li><Link href={`${prefix}/catalog`} className="hover:text-brand">{t.nav.catalog}</Link></li>
            <li><Link href={`${prefix}/about`} className="hover:text-brand">{t.nav.about}</Link></li>
            <li><Link href={`${prefix}/contact`} className="hover:text-brand">{t.nav.contact}</Link></li>
          </ul>
        </nav>
        <div>
          <p className="mb-2 font-bold text-text">{t.common.footer_contact}</p>
          <ul className="space-y-1.5">
            {s["contact.email"] && <li>{s["contact.email"]}</li>}
            {s["contact.phone"] && <li className="tnum">{s["contact.phone"]}</li>}
            {s["contact.address"] && <li>{s["contact.address"]}</li>}
          </ul>
        </div>
        <div>
          <p className="mb-2 font-bold text-text">EN · فا · 中文</p>
          <ul className="space-y-1.5">
            <li><Link href="/en" hrefLang="en" className="hover:text-brand">English</Link></li>
            <li><Link href="/fa" hrefLang="fa" className="hover:text-brand">فارسی</Link></li>
            <li><Link href="/zh-CN" hrefLang="zh-CN" className="hover:text-brand">中文</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 text-xs">
          <span>© {year} {s["company.name"] ?? "Industrial B2B Steel"} — {t.common.footer_rights}</span>
          <span className="tnum">{locale}</span>
        </div>
      </div>
    </footer>
  );
}
