import { headers } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_DIR } from "@/i18n";
import { StoreError } from "@/components/store-error";
import "./globals.css";
export default async function GlobalNotFound() {
  const raw = (await headers()).get("x-store-locale") ?? "";
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  return (
    <html lang={locale} dir={LOCALE_DIR[locale]}>
      <body>
        <main className="grid min-h-dvh items-center">
          <StoreError locale={locale} code={404} standalone />
        </main>
      </body>
    </html>
  );
}
