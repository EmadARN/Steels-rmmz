import { Mail, Phone, MapPin } from "lucide-react";
import { buildCmsMetadata } from "@/components/shared/cms-page";
import { getCmsPage } from "@/lib/cms";
import { getSettings } from "@/lib/settings";
import { isLocale, type Locale } from "@/i18n";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }) =>
  params.then((p) => buildCmsMetadata("contact", p.locale));

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = (isLocale(raw) ? raw : "en") as Locale;
  const [s, page] = await Promise.all([getSettings(), getCmsPage("contact")]);
  const title = page ? (locale === "fa" ? page.titleFa : locale === "zh-CN" ? page.titleZh : page.titleEn) : "Contact";
  const body = page ? (locale === "fa" ? page.bodyFa : locale === "zh-CN" ? page.bodyZh : page.bodyEn) : "";
  const heading = locale === "fa" ? "راه‌های ارتباطی" : locale === "zh-CN" ? "联系方式" : "Contact channels";
  const channels = [
    { icon: Mail, value: s["contact.email"], href: s["contact.email"] ? `mailto:${s["contact.email"]}` : undefined },
    { icon: Phone, value: s["contact.phone"], href: s["contact.phone"] ? `tel:${s["contact.phone"]}` : undefined },
    { icon: MapPin, value: s["contact.address"], href: undefined },
  ];
  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <h1 className="text-3xl font-extrabold text-text">{title}</h1>
      {body && <p className="mt-4 text-muted">{body}</p>}
      <h2 className="mt-8 text-sm font-bold uppercase tracking-widest text-muted">{heading}</h2>
      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {channels.map(({ icon: Icon, value, href }, i) => value ? (
          <li key={i} className="flex items-center gap-4 p-4 text-sm">
            <Icon size={18} className="shrink-0 text-brand" aria-hidden="true" />
            {href ? <a href={href} className="cursor-pointer font-semibold text-text hover:text-brand" dir="ltr">{value}</a> : <span className="text-text">{value}</span>}
          </li>
        ) : null)}
      </ul>
    </div>
  );
}
