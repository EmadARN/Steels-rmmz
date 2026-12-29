"use client";
import { useParams } from "next/navigation";
import { DEFAULT_LOCALE, isLocale, LOCALE_DIR } from "@/i18n";
import { StoreError } from "@/components/store-error";
import "./globals.css";
export default function GlobalError({ retry }: { error: Error; retry: () => void }) {
  const raw = useParams<{ locale: string }>()?.locale ?? "";
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  return (
    <html lang={locale} dir={LOCALE_DIR[locale]}>
      <body>
        <main className="grid min-h-dvh items-center">
          <StoreError locale={locale} code={500} retry={retry} standalone />
        </main>
      </body>
    </html>
  );
}
