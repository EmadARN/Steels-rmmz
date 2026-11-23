import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCmsPage } from "@/lib/cms";
import { isLocale, type Locale } from "@/i18n";

export async function buildCmsMetadata(slug: string, rawLocale: string): Promise<Metadata> {
  const locale = (isLocale(rawLocale) ? rawLocale : "en") as Locale;
  const page = await getCmsPage(slug);
  const title = page ? (locale === "fa" ? page.titleFa : locale === "zh-CN" ? page.titleZh : page.titleEn) : slug;
  return { title, alternates: { canonical: `/${locale}/${slug}`, languages: { en: `/en/${slug}`, fa: `/fa/${slug}`, "zh-CN": `/zh-CN/${slug}`, "x-default": `/en/${slug}` } } };
}

export async function CmsBody({ slug, locale }: { slug: string; locale: Locale }) {
  const page = await getCmsPage(slug);
  if (!page || !page.isPublished) notFound();
  const title = locale === "fa" ? page.titleFa : locale === "zh-CN" ? page.titleZh : page.titleEn;
  const body = locale === "fa" ? page.bodyFa : locale === "zh-CN" ? page.bodyZh : page.bodyEn;
  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <h1 className="text-3xl font-extrabold text-text">{title}</h1>
      <p className="mt-6 whitespace-pre-line leading-8 text-muted">{body}</p>
    </div>
  );
}
