import type { Locale } from "@/i18n/config";

export const office = { phone: "021-26113043", tel: "+982126113043", email: "habibi@yinghaico.com" };
export const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://steel.rmmz.ir").origin;
export const parentName = {
  en: "A member of Yinghai Group",
  fa: "زیرمجموعه گروه اینگهای",
  "zh-CN": "盈海集团旗下成员",
};
export function brandName(locale: Locale, configured?: string) {
  if (configured?.trim() && configured !== "Industrial B2B Steel") return configured;
  return { en: "Yinghai Steel", fa: "فولاد اینگهای", "zh-CN": "盈海钢材" }[locale];
}
