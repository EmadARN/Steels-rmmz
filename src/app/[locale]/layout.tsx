import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Toaster } from "sonner";
import { LOCALES, LOCALE_DIR, getDict, isLocale, type Locale } from "@/i18n";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { getSettings } from "@/lib/settings";
import "../globals.css";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : "en";
  const t = getDict(locale);
  const s = await getSettings();
  const name = s["company.name"] ?? "Industrial B2B Steel";
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: { default: name, template: `%s | ${name}` },
    description: t.hero.subtitle,
    openGraph: { siteName: name, locale: locale === "fa" ? "fa_IR" : locale === "zh-CN" ? "zh_CN" : "en_US", type: "website" },
  };
}

const themeInit = `(function(){try{var s=localStorage.getItem('ib2b_theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;
  return (
    <html lang={locale} dir={LOCALE_DIR[locale]} suppressHydrationWarning>
      <body className="min-h-screen bg-bg font-sans text-text antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-fg">{getDict(locale).site.skip}</a>
        <Header locale={locale} />
        <main id="main">{children}</main>
        <Footer locale={locale} />
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
