import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";

export function preferredLocale(savedLocale?: string): Locale {
  return savedLocale && isLocale(savedLocale) ? savedLocale : DEFAULT_LOCALE;
}
