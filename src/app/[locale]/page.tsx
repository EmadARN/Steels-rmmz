import { Brochure } from "@/components/product/brochure";
import { buyer } from "@/i18n/buyer";
import { SalesCall } from "@/components/shared/sales-call";
import { salesCopy } from "@/i18n/sales";
import { customCopy } from "@/i18n/custom";
import { siteOrigin, brandName, parentName } from "@/lib/brand";
import Link from "next/link";
import {
  BadgeCheck,
  ClipboardCheck,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  CreditCard,
  FileCheck2,
  Layers3,
  ListChecks,
  Plus,
  Ruler,
} from "lucide-react";
import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { DEFAULT_LOCALE, getDict, isLocale, type Locale } from "@/i18n";
import { getEditorial } from "@/i18n/editorial";
import { getFeatured, getCategories, getCategoryImages } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { ProductCard } from "@/components/product/product-card";
import { ProductImage } from "@/components/product/product-image";
import { MaterialShowcase } from "@/components/product/material-showcase";
import { EditorialMotion } from "@/components/shared/editorial-motion";
import { localizedName } from "@/i18n/content";
import { experience } from "@/i18n/experience";
import { productFamilies, type ProductFamily } from "@/lib/product-families";

const categoryIllustrations = new Map<string, string>(
  Object.values(productFamilies).map(({ category, image }) => [category, image]),
);
const heroOrder: ProductFamily[] = ["coil", "sheet", "bar", "weldedPipe", "seamlessPipe"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const s = await getSettings();
  return {
    title: { absolute: `${getDict(locale).hero.title} | ${brandName(locale, s["company.name"])}` },
    description: getEditorial(locale).heroBody,
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", fa: "/fa", "zh-CN": "/zh-CN", "x-default": `/${DEFAULT_LOCALE}` },
    },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const content = getEditorial(locale);
  const showcase = experience[locale];
  const p = `/${locale}`;
  const [featured, cats, categoryImages, faqRows, s] = await Promise.all([
    getFeatured(locale, 4),
    getCategories(),
    getCategoryImages(),
    db.select().from(faqs).where(eq(faqs.isPublished, true)).orderBy(asc(faqs.sort)).limit(4),
    getSettings(),
  ]);
  const siteUrl = siteOrigin;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brandName(locale, s["company.name"]),
    inLanguage: locale,
    publisher: {
      "@type": "Organization",
      name: brandName(locale, s["company.name"]),
      logo: siteOrigin + "/steel-light.svg",
      parentOrganization: { "@type": "Organization", name: "Yinghai Group", url: "https://yinghaico.com" },
    },
    url: `${siteUrl}/${locale}`,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/${locale}/catalog?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
  const steps = [
    { icon: ClipboardList, title: t.steps.s1_t, detail: t.steps.s1_d },
    { icon: ListChecks, title: t.steps.s2_t, detail: t.steps.s2_d },
    { icon: FileCheck2, title: t.steps.s3_t, detail: t.steps.s3_d },
    { icon: CreditCard, title: t.steps.s4_t, detail: t.steps.s4_d },
  ];
  const faqOf =
    locale === "fa"
      ? (f: (typeof faqRows)[number]) => [f.questionFa, f.answerFa]
      : locale === "zh-CN"
        ? (f: (typeof faqRows)[number]) => [f.questionZh, f.answerZh]
        : (f: (typeof faqRows)[number]) => [f.questionEn, f.answerEn];
  const materials = heroOrder.map((family) => {
    const { category, image } = productFamilies[family];
    const available = cats.some((c) => c.slug === category)
      ? category
      : family.endsWith("Pipe") && cats.some((c) => c.slug === "stainless-pipes")
        ? "stainless-pipes"
        : undefined;
    return {
      family,
      ...showcase.families[family],
      image,
      href: available
        ? `${p}/catalog?${new URLSearchParams({ category: available })}`
        : `${p}/custom-order?family=${family}#rfq-heading`,
      action: available ? content.openProducts : customCopy[locale].link,
    };
  });

  return (
    <EditorialMotion>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="editorial-hero" aria-labelledby="home-title">
        <div className="store-container editorial-hero-inner">
          <div className="editorial-hero-copy">
            <p className="editorial-overline editorial-hero-kicker">{t.hero.kicker}</p>
            <h1 id="home-title" className="editorial-hero-title">
              {t.hero.title}
              <span>{content.heroAccent}</span>
            </h1>
            <p className="editorial-hero-body">{content.heroBody}</p>
            <div className="editorial-actions">
              <Link
                href={`${p}/custom-order#rfq-heading`}
                prefetch={false}
                className="editorial-button editorial-button--light"
              >
                {salesCopy[locale].quote}
                <ArrowUpRight size={19} className="rtl:-scale-x-100" aria-hidden="true" />
              </Link>
              {cats.length > 0 ? (
                <Link
                  href={`${p}/catalog`}
                  prefetch={false}
                  className="editorial-button editorial-button--outline"
                >
                  {t.hero.cta_primary}
                  <ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" />
                </Link>
              ) : (
                <SalesCall locale={locale} compact />
              )}
            </div>
            {cats.length > 0 && (
              <a href="#families" className="editorial-scroll">
                <ArrowDown size={17} aria-hidden="true" />
                {content.arrowToSection}
              </a>
            )}
          </div>
          <MaterialShowcase
            label={showcase.materials}
            browseLabel={content.openProducts}
            materials={materials}
          />
        </div>
      </section>

      <div className="buyer-benefits">
        <ul className="store-container grid grid-cols-2 lg:grid-cols-4">
          <li>
            <a href="https://yinghaico.com">
              <Layers3 aria-hidden />
              {parentName[locale]}
              <ArrowUpRight size={15} aria-hidden />
            </a>
          </li>
          {[Ruler, BadgeCheck, ClipboardCheck].map((Icon, i) => (
            <li key={i}>
              <Icon aria-hidden />
              {buyer[locale].trust[i]}
            </li>
          ))}
        </ul>
      </div>

      {cats.length > 0 && (
        <section id="families" className="store-container editorial-section" aria-labelledby="family-title">
          <div className="editorial-section-head" data-editorial-reveal>
            <div>
              <h2 id="family-title" className="editorial-section-title">
                {t.storefront.browseFamilies}
              </h2>
              <p>{content.familiesIntro}</p>
            </div>
            <Link href={`${p}/catalog`} prefetch={false} className="editorial-link">
              {t.prod.view_all}
              <ArrowUpRight size={18} className="rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
          <ul className="editorial-families">
            {cats.map((category) => {
              const image = categoryImages.get(category.id) ?? categoryIllustrations.get(category.slug);
              return (
                <li key={category.id} className="min-w-0" data-editorial-reveal>
                  <Link
                    href={`${p}/catalog?${new URLSearchParams({ category: category.slug })}`}
                    prefetch={false}
                    className="editorial-family"
                  >
                    <span className="editorial-family-media" aria-hidden="true">
                      {image ? (
                        <ProductImage
                          src={image}
                          alt=""
                          fill
                          sizes="(min-width: 1344px) 246px, (min-width: 1024px) 20vw, 50vw"
                        />
                      ) : (
                        <Layers3 size={44} strokeWidth={1} />
                      )}
                    </span>
                    <span className="editorial-family-title">
                      <span>{localizedName(locale, category)}</span>
                      <span className="editorial-family-arrow">
                        <ArrowUpRight size={19} className="rtl:-scale-x-100" aria-hidden="true" />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {featured.length > 0 && (
        <section
          className="store-container editorial-section editorial-featured"
          aria-labelledby="featured-title"
        >
          <div className="editorial-section-head" data-editorial-reveal>
            <div>
              <h2 id="featured-title" className="editorial-section-title">
                {t.prod.featured}
              </h2>
              <p>{content.featuredIntro}</p>
            </div>
            <Link href={`${p}/catalog`} prefetch={false} className="editorial-link">
              {t.prod.view_all}
              <ArrowUpRight size={18} className="rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
          <div className="store-product-grid store-product-grid--wide">
            {featured.map((product) => (
              <div key={product.slug} data-editorial-reveal>
                <ProductCard p={product} locale={locale} />
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="store-container mb-8">
        <Brochure locale={locale} />
      </div>
      <section className="editorial-guide" aria-labelledby="guide-title">
        <div className="store-container editorial-guide-inner">
          <div className="editorial-guide-intro" data-editorial-reveal>
            <span className="editorial-guide-icon">
              <Ruler size={25} aria-hidden="true" />
            </span>
            <h2 id="guide-title" className="editorial-section-title">
              {content.fieldGuide}
            </h2>
            <p>{content.guideIntro}</p>
            <Link href={`${p}/contact`} prefetch={false} className="editorial-link">
              {t.nav.contact}
              <ArrowUpRight size={18} className="rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
          <div className="editorial-guide-list" data-editorial-reveal>
            {content.guide.map(({ title, body }, index) => (
              <details
                key={title}
                name="buying-guide"
                open={index === 0}
                className="store-disclosure editorial-disclosure"
              >
                <summary>
                  {title}
                  <Plus size={21} aria-hidden="true" />
                </summary>
                <p>{body}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="editorial-process" aria-labelledby="process-title">
        <div className="store-container editorial-process-inner">
          <div data-editorial-reveal>
            <h2 id="process-title" className="editorial-section-title">
              {t.steps.title}
            </h2>
            <p>{content.orderIntro}</p>
            <Link
              href={`${p}/custom-order`}
              prefetch={false}
              className="editorial-button editorial-button--light mt-6"
            >
              {t.cta.button}
              <ArrowUpRight size={18} className="rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
          <ol className="editorial-steps">
            {steps.map(({ icon: Icon, title, detail }) => (
              <li key={title} data-editorial-reveal>
                <span className="editorial-step-icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="store-container editorial-section editorial-end">
        {faqRows.length > 0 && (
          <section data-editorial-reveal aria-labelledby="faq-title">
            <h2 id="faq-title" className="editorial-section-title">
              {t.faq.title}
            </h2>
            <div className="mt-5">
              {faqRows.map((f) => {
                const [question, answer] = faqOf(f);
                return (
                  <details key={f.id} name="storefront-faq" className="store-disclosure editorial-disclosure">
                    <summary>
                      {question}
                      <Plus size={21} aria-hidden="true" />
                    </summary>
                    <p>{answer}</p>
                  </details>
                );
              })}
            </div>
          </section>
        )}
        <section className="editorial-contact-promo" data-editorial-reveal>
          <h2 className="editorial-section-title">{content.contactHeading}</h2>
          <p>{content.contactIntro}</p>
          <Link href={`${p}/contact`} prefetch={false} className="editorial-button editorial-button--dark">
            {t.nav.contact}
            <ArrowUpRight size={18} className="rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </EditorialMotion>
  );
}
