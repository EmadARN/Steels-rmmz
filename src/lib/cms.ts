import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cmsPages } from "@/db/schema";
export async function getCmsPage(slug: string) {
  const [row] = await db.select().from(cmsPages).where(eq(cmsPages.slug, slug)).limit(1);
  return row ?? null;
}
