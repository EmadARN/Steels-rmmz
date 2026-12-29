import { ArrowRight, House, RotateCw } from "lucide-react";
import { getDict, type Locale } from "@/i18n";
import { brandName } from "@/lib/brand";
import { Logo } from "./layout/logo";
import "./store-error.css";

type Props = { locale: Locale; standalone?: boolean } & (
  { code: 404; retry?: never } | { code: 500; retry: () => void }
);

export function StoreError({ locale, code, retry, standalone }: Props) {
  const { common: t, nav } = getDict(locale);
  const home = "/" + locale;
  return (
    <section className="store-error-shell" aria-labelledby="error-heading">
      <div className="store-error-panel">
        <div className="store-error-photo" dir="ltr">
          <span>{code}</span>
        </div>
        <div className="store-error-copy">
          {standalone && (
            <a href={home} className="mb-7 inline-flex">
              <Logo name={brandName(locale)} />
            </a>
          )}
          <h1 id="error-heading" className="store-heading">
            {code === 404 ? t.notfound_title : t.error_title}
          </h1>
          <p className="mt-3 max-w-md leading-8 text-muted">
            {code === 404 ? t.notfound_body : t.error_body}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {retry ? (
              <button type="button" className="store-button" onClick={retry}>
                <RotateCw size={17} aria-hidden />
                {t.retry}
              </button>
            ) : (
              <a className="store-button" href={home + "/catalog"}>
                {nav.catalog}
                <ArrowRight className="rtl:-scale-x-100" size={17} aria-hidden />
              </a>
            )}
            <a className="store-button store-button--secondary" href={home}>
              <House size={17} aria-hidden />
              {t.back_home}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
