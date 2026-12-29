import type { Locale } from "./config";

export function localizedName(locale: Locale, value: { nameEn: string; nameFa: string; nameZh: string }) {
  if (locale === "fa") return value.nameFa;
  if (locale === "zh-CN") return value.nameZh;
  return value.nameEn;
}

export function unitLabel(unit: string, locale: Locale) {
  const units: Record<string, Record<Locale, string>> = {
    kg: { en: "kg", fa: "کیلوگرم", "zh-CN": "千克" },
    meter: { en: "m", fa: "متر", "zh-CN": "米" },
    piece: { en: "pcs", fa: "عدد", "zh-CN": "件" },
    sheet: { en: "sheets", fa: "برگ", "zh-CN": "张" },
  };
  return units[unit]?.[locale] ?? unit;
}
