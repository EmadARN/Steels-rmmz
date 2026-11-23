import { Mail, Phone, MapPin } from "lucide-react";
import { buildCmsMetadata } from "@/components/shared/cms-page";
import { getCmsPage } from "@/lib/cms";
import { submitContactAction } from "@/lib/actions/contact";
import { getDict } from "@/i18n";
import { getSettings } from "@/lib/settings";
import { isLocale, type Locale } from "@/i18n";

export const generateMetadata = ({ params }: { params: Promise<{ locale: string }> }) =>
  params.then((p) => buildCmsMetadata("contact", p.locale));

export default async function ContactPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = (isLocale(raw) ? raw : "en") as Locale;
  const [s, page] = await Promise.all([getSettings(), getCmsPage("contact")]);
  const title = page ? (locale === "fa" ? page.titleFa : locale === "zh-CN" ? page.titleZh : page.titleEn) : "Contact";
  const body = page ? (locale === "fa" ? page.bodyFa : locale === "zh-CN" ? page.bodyZh : page.bodyEn) : "";
  const t = getDict(locale);
  const field = "h-10 w-full rounded-md border border-border bg-bg px-3 text-sm outline-none focus:border-brand";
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
      <section aria-labelledby="cf" className="mt-10 rounded-xl border border-border bg-surface p-5">
        <h2 id="cf" className="font-bold text-text">{t.contact_form_title}</h2>
        {sp.ok && <p role="status" className="mt-3 text-xs font-bold text-success">{t.contact_sent}</p>}
        {sp.err && <p role="alert" className="mt-3 text-xs font-bold text-error">{t.contact_err}</p>}
        <form action={submitContactAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="locale" value={locale} />
          <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <input name="name" required minLength={2} maxLength={100} placeholder={t.cart.name} aria-label={t.cart.name} className={field} />
          <input name="email" type="email" required maxLength={200} placeholder={t.cart.email} aria-label={t.cart.email} dir="ltr" className={field} />
          <textarea name="message" required minLength={10} maxLength={2000} rows={4} placeholder={t.contact_msg} aria-label={t.contact_msg} className={`${field} h-auto py-3 sm:col-span-2`} />
          <div className="sm:col-span-2"><button type="submit" className="h-11 cursor-pointer rounded-md bg-brand px-6 font-bold text-brand-fg hover:bg-brand-hover">{t.send_msg}</button></div>
        </form>
      </section>
    </div>
  );
}
