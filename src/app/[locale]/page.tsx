import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { getDict, isLocale, type Locale } from "@/i18n";
import { getFeatured, getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { ProductCard } from "@/components/product/product-card";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : "en") as Locale;
  const t = getDict(locale);
  const s = await getSettings();
  const name = s["company.name"] ?? "Industrial B2B Steel";
  return {
    title: name,
    description: t.hero.subtitle,
    alternates: { canonical: `/${locale}`, languages: { en: "/en", fa: "/fa", "zh-CN": "/zh-CN", "x-default": "/en" } },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  const t = getDict(locale);
  const p = `/${locale}`;
  const [featured, cats, faqRows, s] = await Promise.all([
    getFeatured(locale, 4), getCategories(),
    db.select().from(faqs).where(eq(faqs.isPublished, true)).orderBy(asc(faqs.sort)).limit(4),
    getSettings(),
  ]);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const jsonLd = { "@context": "https://schema.org", "@type": "WebSite", name: s["company.name"], url: `${siteUrl}/${locale}`, potentialAction: { "@type": "SearchAction", target: `${siteUrl}/${locale}/catalog?q={search_term_string}`, "query-input": "required name=search_term_string" } };
  const steps = [ [t.steps.s1_t, t.steps.s1_d], [t.steps.s2_t, t.steps.s2_d], [t.steps.s3_t, t.steps.s3_d], [t.steps.s4_t, t.steps.s4_d] ];
  const whys = [ [t.why.w1_t, t.why.w1_d], [t.why.w2_t, t.why.w2_d], [t.why.w3_t, t.why.w3_d] ];
  const faqOf = locale === "fa" ? (f: typeof faqRows[number]) => [f.questionFa, f.answerFa] : locale === "zh-CN" ? (f: typeof faqRows[number]) => [f.questionZh, f.answerZh] : (f: typeof faqRows[number]) => [f.questionEn, f.answerEn];
  const catName = (c: typeof cats[number]) => locale === "fa" ? c.nameFa : locale === "zh-CN" ? c.nameZh : c.nameEn;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="relative isolate overflow-hidden">
        <Image src="/images/hero.jpg" alt="Stainless steel sheets, pipes and coils stacked in an industrial warehouse" fill priority sizes="100vw" className="-z-10 object-cover" />
        <div className="-z-10 absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/10 rtl:bg-gradient-to-l" />
        <div className="mx-auto max-w-7xl px-6 py-24 md:py-32">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">{t.hero.kicker}</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-extrabold leading-[1.15] text-white md:text-5xl">{t.hero.title}</h1>
          <p className="mt-4 max-w-xl text-base text-white/85">{t.hero.subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`${p}/catalog`} className="cursor-pointer rounded-md bg-brand px-6 py-3 font-bold text-brand-fg hover:bg-brand-hover">{t.hero.cta_primary}</Link>
            <Link href={`${p}/cart`} className="cursor-pointer rounded-md border border-white/40 px-6 py-3 font-bold text-white backdrop-blur-sm hover:bg-white/10">{t.hero.cta_secondary}</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-14" aria-labelledby="fam">
        <h2 id="fam" className="text-2xl font-extrabold text-text">{t.fam.title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">{t.fam.subtitle}</p>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {cats.map((c, i) => (
            <Link key={c.id} href={`${p}/catalog?category=${c.slug}`} className="group cursor-pointer rounded-xl border border-border bg-surface p-5 hover:border-brand">
              <span className="tnum text-xs font-bold text-muted">0{i + 1}</span>
              <h3 className="mt-2 text-sm font-bold leading-snug text-text group-hover:text-brand">{catName(c)}</h3>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-14" aria-labelledby="feat">
        <div className="flex items-end justify-between gap-4">
          <h2 id="feat" className="text-2xl font-extrabold text-text">{t.prod.featured}</h2>
          <Link href={`${p}/catalog`} className="cursor-pointer text-sm font-bold text-brand hover:underline">{t.prod.view_all} →</Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((prod) => <ProductCard key={prod.slug} p={prod} locale={locale} />)}
        </div>
      </section>

      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-6 py-14" aria-labelledby="steps">
          <h2 id="steps" className="text-2xl font-extrabold text-text">{t.steps.title}</h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([title, d]) => (
              <li key={title} className="rounded-xl border border-border bg-bg p-5">
                <p className="font-bold text-brand">{title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-14" aria-labelledby="why">
        <h2 id="why" className="text-2xl font-extrabold text-text">{t.why.title}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {whys.map(([title, d]) => (
            <div key={title} className="rounded-xl border border-border bg-surface p-6 border-s-4 border-s-brand">
              <h3 className="font-bold text-text">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-14" aria-labelledby="faq">
        <h2 id="faq" className="text-2xl font-extrabold text-text">{t.faq.title}</h2>
        <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-surface">
          {faqRows.map((f, i) => { const [q, a] = faqOf(f); return (
            <details key={i} className="group p-5">
              <summary className="cursor-pointer list-none font-bold text-text marker:hidden flex items-center justify-between gap-4">{q}<span aria-hidden="true" className="text-brand group-open:rotate-45 transition-transform">+</span></summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
            </details>
          ); })}
        </div>
      </section>

      <section className="bg-brand text-brand-fg">
        <div className="mx-auto max-w-7xl px-6 py-12 flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold">{t.cta.title}</h2>
            <p className="mt-1 text-sm opacity-90">{t.cta.subtitle}</p>
          </div>
          <Link href={`${p}/cart`} className="cursor-pointer rounded-md bg-white px-6 py-3 font-bold text-[#0f4c81] hover:bg-amber-100">{t.cta.button}</Link>
        </div>
      </section>
    </>
  );
}
