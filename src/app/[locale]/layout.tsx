import { siteOrigin, brandName } from "@/lib/brand";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Toaster } from "sonner";
import { DEFAULT_LOCALE, LOCALES, LOCALE_DIR, getDict, isLocale, type Locale } from "@/i18n";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { SiteSmoothScroll } from "@/components/layout/site-smooth-scroll";
import { getSettings } from "@/lib/settings";
import "lenis/dist/lenis.css";
import "../globals.css";
import "../buyer.css";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const t = getDict(locale);
  const s = await getSettings();
  const name = brandName(locale, s["company.name"]);
  return {
    metadataBase: new URL(siteOrigin),
    title: { default: name, template: `%s | ${name}` },
    description: t.hero.subtitle,
    twitter: { card: "summary_large_image", images: ["/images/steel-warehouse.webp"] },
    openGraph: {
      siteName: name,
      locale: locale === "fa" ? "fa_IR" : locale === "zh-CN" ? "zh_CN" : "en_US",
      type: "website",
      images: ["/images/steel-warehouse.webp"],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;
  const font = locale === "fa" ? "/fonts/IRANYekanWebRegular.woff" : "/fonts/inter-latin-wght-normal.woff2";
  return (
    <html lang={locale} dir={LOCALE_DIR[locale]}>
      <head>
        <link
          rel="preload"
          href={font}
          as="font"
          type={locale === "fa" ? "font/woff" : "font/woff2"}
          crossOrigin="anonymous"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-bg font-sans text-text antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-fg"
        >
          {getDict(locale).site.skip}
        </a>
        <Header locale={locale} />
        <main id="main" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <Footer locale={locale} />
        <SiteSmoothScroll />
        <Toaster position="top-center" dir={LOCALE_DIR[locale]} richColors closeButton />
      </body>
    </html>
  );
}
