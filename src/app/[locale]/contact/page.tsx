import { customCopy } from "@/i18n/custom";
import { office } from "@/lib/brand";
import { experience } from "@/i18n/experience";
import Link from "next/link";
import { ContactMotion } from "./contact-motion";
import { ArrowRight, ArrowUpRight, Check, ListChecks, Mail, MapPin, Phone } from "lucide-react";
import { buildCmsMetadata } from "@/components/shared/cms-page";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ContactForm } from "@/components/shared/contact-form";
import { getCmsPage, publicCmsBody } from "@/lib/cms";
import { DEFAULT_LOCALE, getDict, isLocale } from "@/i18n";
import { getEditorial } from "@/i18n/editorial";
import { getSettings } from "@/lib/settings";
import { publicContactEmail } from "@/lib/storefront-publication";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  return { ...(await buildCmsMetadata("contact", locale)), description: getEditorial(locale).contactIntro };
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const [s, page] = await Promise.all([getSettings(), getCmsPage("contact")]);
  const t = getDict(locale);
  const content = getEditorial(locale);
  const published = page?.isPublished ? page : null;
  const label = published
    ? { en: published.titleEn, fa: published.titleFa, "zh-CN": published.titleZh }[locale]
    : t.nav.contact;
  const body = published ? publicCmsBody(published, locale) : undefined;
  const email = publicContactEmail(s["contact.email"]) || office.email;
  const channels = [
    {
      icon: Mail,
      label: content.contactLabels[0],
      value: email,
      href: email ? `mailto:${email}` : undefined,
    },
    {
      icon: Phone,
      label: content.contactLabels[1],
      value: s["contact.phone"] || office.phone,
      href: `tel:${s["contact.phone"] || office.tel}`,
    },
    {
      icon: MapPin,
      label: content.contactLabels[2],
      value: s["contact.address"] || experience[locale].addressValue,
      href: undefined,
    },
  ].filter((channel) => channel.value);

  return (
    <>
      <section className="editorial-contact-hero" aria-labelledby="contact-title">
        <div className="store-container contact-stage">
          <div className="editorial-contact-intro">
            <Breadcrumbs
              label={t.storefront.breadcrumb}
              items={[{ label: t.nav.home, href: `/${locale}` }, { label }]}
            />
            <h1 id="contact-title" className="editorial-contact-title">
              {content.contactHeading}
            </h1>
            <p>{body || content.contactIntro}</p>
            <a href="#contact-form" className="editorial-contact-jump">
              {t.contact_form_title}
              <ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" />
            </a>
          </div>
          <ContactMotion />
        </div>
      </section>
      <div className="store-container editorial-contact-body">
        <section
          id="contact-form"
          tabIndex={-1}
          aria-labelledby="contact-form-heading"
          className="editorial-contact-form"
        >
          <h2 id="contact-form-heading" className="editorial-section-title">
            {t.contact_form_title}
          </h2>
          <p className="mt-3 max-w-lg leading-relaxed text-muted">{content.contactFormIntro}</p>
          <ContactForm
            locale={locale}
            placeholder={content.messagePlaceholder}
            t={{
              contact_sent: t.contact_sent,
              contact_err: t.contact_err,
              contact_msg: t.contact_msg,
              send_msg: t.send_msg,
              failure: t.storefront.actionFailed,
              cart: { name: t.cart.name, email: t.cart.email, submitting: t.cart.submitting },
            }}
          />
        </section>
        <aside className="editorial-contact-aside">
          <section className="editorial-contact-brief" aria-labelledby="contact-brief-title">
            <ListChecks size={25} aria-hidden="true" />
            <h2 id="contact-brief-title" className="store-subheading">
              {content.contactBrief}
            </h2>
            <p>{content.contactBriefIntro}</p>
            <ul>
              {content.contactBriefItems.map((item) => (
                <li key={item}>
                  <Check size={17} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          {channels.length > 0 && (
            <section className="editorial-contact-channels" aria-labelledby="contact-channels">
              <h2 id="contact-channels" className="store-subheading">
                {content.contactMethods}
              </h2>
              <dl>
                {channels.map(({ icon: Icon, label, value, href }) => (
                  <div key={label}>
                    <dt>
                      <Icon size={17} aria-hidden="true" />
                      {label}
                    </dt>
                    <dd>
                      {href ? (
                        <a href={href} className="store-link">
                          <bdi dir="ltr">{value}</bdi>
                        </a>
                      ) : (
                        <bdi>{value}</bdi>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <div className="editorial-contact-links">
            <Link href={`/${locale}/catalog`} prefetch={false} className="editorial-link">
              {content.openProducts}
              <ArrowUpRight size={17} className="rtl:-scale-x-100" aria-hidden="true" />
            </Link>
            <Link href={`/${locale}/custom-order`} prefetch={false} className="editorial-link">
              {customCopy[locale].title}
              <ArrowUpRight size={17} className="rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
