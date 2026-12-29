import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cmsPages } from "@/db/schema";
import type { Locale } from "@/i18n";

const seededBodies = {
  en: "Content for this page is managed from the admin dashboard.",
  fa: "محتوای این صفحه از طریق داشبورد مدیریت ویرایش می‌شود.",
  "zh-CN": "此页面的内容由后台管理系统维护。",
};

export function publicCmsBody(page: typeof cmsPages.$inferSelect, locale: Locale) {
  const body = { en: page.bodyEn, fa: page.bodyFa, "zh-CN": page.bodyZh }[locale]?.trim();
  return body === seededBodies[locale] ? undefined : body;
}
export async function getCmsPage(slug: string) {
  const [row] = await db.select().from(cmsPages).where(eq(cmsPages.slug, slug)).limit(1);
  return row ?? null;
}
