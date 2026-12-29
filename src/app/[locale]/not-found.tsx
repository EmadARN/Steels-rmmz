"use client";
import { useParams } from "next/navigation";
import { DEFAULT_LOCALE, isLocale } from "@/i18n";
import { StoreError } from "@/components/store-error";
export default function LocaleNotFound() {
  const raw = useParams<{ locale: string }>()?.locale ?? "";
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  return <StoreError locale={locale} code={404} />;
}
