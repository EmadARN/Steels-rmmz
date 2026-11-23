import { en, type Dict } from "./en";
import { fa } from "./fa";
import { zhCN } from "./zh-CN";

export const LOCALES = ["en", "fa", "zh-CN"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_DIR: Record<Locale, "ltr" | "rtl"> = { en: "ltr", fa: "rtl", "zh-CN": "ltr" };
const DICTS: Record<Locale, Dict> = { en, fa, "zh-CN": zhCN };
export function isLocale(v: string): v is Locale {
  return (LOCALES as readonly string[]).includes(v);
}
export function getDict(locale: Locale): Dict {
  return DICTS[locale];
}
export const INTL_LOCALE: Record<Locale, string> = { en: "en-US", fa: "fa-IR", "zh-CN": "zh-CN" };
