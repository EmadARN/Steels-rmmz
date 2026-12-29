import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Check } from "lucide-react";
import { getCmsPage, publicCmsBody } from "@/lib/cms";
import { DEFAULT_LOCALE, getDict, isLocale, type Locale } from "@/i18n";
import { Breadcrumbs } from "./breadcrumbs";
import { EditorialMotion } from "./editorial-motion";
import Image from "next/image";
import { parentName } from "@/lib/brand";
import { experience } from "@/i18n/experience";

export async function buildCmsMetadata(slug: string, rawLocale: string): Promise<Metadata> {
  const locale = (isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE) as Locale;
  const page = await getCmsPage(slug);
  const title = page?.isPublished
    ? locale === "fa"
      ? page.titleFa
      : locale === "zh-CN"
        ? page.titleZh
        : page.titleEn
    : slug === "contact"
      ? getDict(locale).nav.contact
      : slug;
  return {
    title,
    description: experience[locale].aboutIntro,
    alternates: {
      canonical: `/${locale}/${slug}`,
      languages: {
        en: `/en/${slug}`,
        fa: `/fa/${slug}`,
        "zh-CN": `/zh-CN/${slug}`,
        "x-default": `/${DEFAULT_LOCALE}/${slug}`,
      },
    },
  };
}

export async function CmsBody({ slug, locale }: { slug: string; locale: Locale }) {
  const page = await getCmsPage(slug);
  if (!page || !page.isPublished) notFound();
  const title = locale === "fa" ? page.titleFa : locale === "zh-CN" ? page.titleZh : page.titleEn;
  const body = publicCmsBody(page, locale);
  const t = getDict(locale);
  const copy = experience[locale];
  return (
    <EditorialMotion>
      <section className="editorial-contact-hero about-hero" aria-labelledby="about-title">
        <div className="about-material" aria-hidden="true">
          <Image
            src="/images/steel-warehouse.webp"
            quality={85}
            alt=""
            fill
            sizes="(min-width: 816px) 74vw, 100vw"
            className="object-cover"
            loading="eager"
            fetchPriority="high"
          />
        </div>
        <svg
          className="about-waves"
          viewBox="0 0 1440 110"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              stroke="#8edcff"
              strokeOpacity={0.44 - i * 0.035}
              d={`M-60 ${65 + i * 7} C300 ${145 - i * 7} 410 ${20 + i * 11} 750 ${70 + i * 5} S1150 ${108 - i * 8} 1500 ${8 + i * 10}`}
            />
          ))}
        </svg>
        <div className="store-container about-hero-grid">
          <div className="editorial-contact-intro">
            <Breadcrumbs
              label={t.storefront.breadcrumb}
              canonical={`/${locale}/${slug}`}
              items={[{ label: t.nav.home, href: `/${locale}` }, { label: title }]}
            />
            <a href="https://yinghaico.com" className="about-group">
              <Image src="/steel-dark.svg" width={28} height={28} alt="" />
              {parentName[locale]}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <h1 id="about-title" className="editorial-contact-title">
              {title}
            </h1>
            <p>{copy.aboutIntro}</p>
            <div className="editorial-actions">
              <Link
                href={`/${locale}/catalog`}
                prefetch={false}
                className="editorial-button editorial-button--light"
              >
                {t.hero.cta_primary}
                <ArrowUpRight size={17} className="rtl:-scale-x-100" aria-hidden="true" />
              </Link>
              <Link
                href={`/${locale}/contact`}
                prefetch={false}
                className="editorial-button editorial-button--outline"
              >
                {t.nav.contact}
              </Link>
            </div>
          </div>
        </div>
      </section>
      <article className="store-container editorial-section about-details">
        <div data-editorial-reveal>
          <h2 className="editorial-section-title">{copy.aboutBodyTitle}</h2>
          <p className="mt-4 max-w-prose whitespace-pre-line leading-loose text-muted">
            {body || copy.aboutBody}
          </p>
        </div>
        <ul className="about-topics" data-editorial-reveal>
          {copy.aboutTopics.map((topic) => (
            <li key={topic}>
              <Check size={19} aria-hidden="true" />
              {topic}
            </li>
          ))}
        </ul>
      </article>
      <section className="store-container pb-14" aria-labelledby="about-purchase">
        <h2 id="about-purchase" className="store-subheading">
          {t.steps.title}
        </h2>
        <ol className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [t.steps.s1_t, t.steps.s1_d],
            [t.steps.s2_t, t.steps.s2_d],
            [t.steps.s3_t, t.steps.s3_d],
            [t.steps.s4_t, t.steps.s4_d],
          ].map(([step, detail]) => (
            <li key={step} className="grid row-span-2 grid-rows-subgrid gap-y-2 border-t-2 border-brand pt-4">
              <h3 className="font-bold">{step}</h3>
              <p className="text-sm leading-relaxed text-muted">{detail}</p>
            </li>
          ))}
        </ol>
        <Link href={`/${locale}/contact#contact-form`} className="store-button mt-7">
          {t.contact_form_title}
        </Link>
      </section>
    </EditorialMotion>
  );
}
