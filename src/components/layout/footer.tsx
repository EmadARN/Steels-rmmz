import { Brochure } from "@/components/product/brochure";
import { brandName, office } from "@/lib/brand";
import Link from "next/link";
import { Globe, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./logo";
import { publicContactEmail } from "@/lib/storefront-publication";
import { getSettings } from "@/lib/settings";
import { getDict, type Locale } from "@/i18n";
import { experience } from "@/i18n/experience";
import { getCategories } from "@/lib/catalog";
import { localizedName } from "@/i18n/content";

export async function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const copy = experience[locale];
  const [s, categories] = await Promise.all([getSettings(), getCategories().catch(() => [])]);
  const prefix = `/${locale}`;
  const email = publicContactEmail(s["contact.email"]) || office.email;
  const phone = s["contact.phone"] || office.phone;
  const year = new Date().getFullYear();
  return (
    <footer className="store-footer text-sm text-muted">
      <div className="store-container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.1fr_1fr_.65fr_1.45fr] lg:py-12">
        <div>
          <Link href={prefix} prefetch={false} className="inline-flex min-h-11 items-center rounded-sm">
            <Logo name={brandName(locale, s["company.name"])} />
          </Link>
          <p className="mt-3 max-w-xs leading-7">{t.hero.subtitle}</p>
          <Brochure locale={locale} compact />
        </div>
        <nav aria-label={t.storefront.categories}>
          <p className="mb-2 font-bold text-text">{t.storefront.categories}</p>
          <ul>
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`${prefix}/catalog?category=${category.slug}`}
                  prefetch={false}
                  className="footer-link"
                >
                  {localizedName(locale, category)}
                </Link>
              </li>
            ))}
            <li>
              <Link href={`${prefix}/catalog`} prefetch={false} className="footer-link">
                {t.prod.view_all}
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <p className="mb-2 font-bold text-text">{t.storefront.companyDetails}</p>
          <ul>
            <li>
              <Link href={`${prefix}/about`} prefetch={false} className="footer-link">
                {t.nav.about}
              </Link>
            </li>
            <li>
              <Link href={`${prefix}/contact`} prefetch={false} className="footer-link">
                {t.nav.contact}
              </Link>
            </li>
          </ul>
        </div>
        <section aria-labelledby="footer-office" className="footer-office">
          <h2 id="footer-office" className="font-bold text-text">
            {copy.office}
          </h2>
          <dl>
            <div>
              <dt>
                <Phone size={16} aria-hidden="true" />
                <span className="sr-only">{copy.phone}</span>
              </dt>
              <dd>
                <a href={`tel:${s["contact.phone"] || office.tel}`}>
                  <bdi dir="ltr">{phone}</bdi>
                </a>
              </dd>
            </div>
            <div>
              <dt>
                <Mail size={16} aria-hidden="true" />
                <span className="sr-only">{copy.email}</span>
              </dt>
              <dd>
                <a href={`mailto:${email}`}>
                  <bdi dir="ltr">{email}</bdi>
                </a>
              </dd>
            </div>
            <div>
              <dt>
                <MapPin size={16} aria-hidden="true" />
                <span className="sr-only">{copy.address}</span>
              </dt>
              <dd>{s["contact.address"] || copy.addressValue}</dd>
            </div>
          </dl>
        </section>
      </div>
      <div className="store-container">
        <div className="footer-credits">
          <span>
            © {new Intl.NumberFormat(locale, { useGrouping: false }).format(year)}{" "}
            <bdi>{brandName(locale, s["company.name"])}</bdi>. {t.common.footer_rights}
          </span>
          <span>
            {locale === "fa"
              ? "نوآوری در فولاد، اعتماد در کیفیت"
              : locale === "zh-CN"
                ? "钢铁创新，品质可信"
                : "Innovation in steel, trust in quality"}
          </span>
          <a href="https://yinghaico.com" className="inline-flex min-h-11 items-center gap-1.5 font-semibold">
            <Globe size={19} aria-hidden="true" />
            <span>
              {locale === "fa" ? (
                <>
                  بخشی از هلدینگ <bdi dir="ltr">Yinghai Co</bdi>
                </>
              ) : locale === "zh-CN" ? (
                "盈海集团旗下成员"
              ) : (
                "A member of Yinghai Group"
              )}
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
