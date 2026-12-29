export const LOCALES = ["en", "fa", "zh-CN"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fa";
export const LOCALE_DIR: Record<Locale, "ltr" | "rtl"> = { en: "ltr", fa: "rtl", "zh-CN": "ltr" };
export const INTL_LOCALE: Record<Locale, string> = { en: "en-US", fa: "fa-IR", "zh-CN": "zh-CN" };

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}
