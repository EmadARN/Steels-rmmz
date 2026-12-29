import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { categories, products } from "@/db/schema";

// Production previews may opt in explicitly against an isolated fixture database.
const showFixtures =
  process.env.NODE_ENV === "development" || process.env.STOREFRONT_SHOW_FIXTURES === "true";

export const storefrontProducts = and(
  eq(products.isPublished, true),
  sql`exists (select 1 from ${categories} where ${categories.id} = ${products.categoryId} and ${categories.isActive})`,
  showFixtures ? undefined : eq(products.demo, false),
);

export function publicContactEmail(value: string | undefined) {
  const email = value?.trim();
  return email && !/@example\.(?:com|net|org)$/i.test(email) ? email : undefined;
}
