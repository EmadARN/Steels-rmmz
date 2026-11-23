import "server-only";
import { alias } from "drizzle-orm/pg-core";
import { and, asc, desc, eq, ilike, or, count, sql, inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { products, productTranslations, categories, productAttributeValues, attributes, productImages } from "@/db/schema";
import type { Locale } from "@/i18n";
import type { CardProduct } from "@/components/product/product-card";

const trLoc = alias(productTranslations, "tr_loc");
const trEn = alias(productTranslations, "tr_en");

export type SearchParams = { q?: string; category?: string; grade?: string; sort?: string; page?: number };
const PER_PAGE = 12;

function baseSelect(locale: Locale) {
  const name = sql<string>`coalesce(${trLoc.name}, ${trEn.name})`;
  return db.select({
    id: products.id, slug: products.slug, sku: products.sku, family: products.family,
    unit: products.unit, priceMode: products.priceMode, priceMinor: products.indicativePriceMinor,
    currency: products.currency, demo: products.demo, stock: products.stockOnHand,
    certificate: products.certificateAvailable, name,
    summary: sql<string>`coalesce(${trLoc.summary}, ${trEn.summary})`,
  })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(trLoc, and(eq(trLoc.productId, products.id), eq(trLoc.locale, locale)))
    .leftJoin(trEn, and(eq(trEn.productId, products.id), eq(trEn.locale, "en")));
}

export async function searchProducts(locale: Locale, sp: SearchParams) {
  const page = Math.max(1, sp.page ?? 1);
  const conds = [eq(products.isPublished, true)];
  if (sp.category) conds.push(eq(categories.slug, sp.category));
  if (sp.q?.trim()) {
    const like = `%${sp.q.trim()}%`;
    conds.push(or(ilike(trLoc.name, like), ilike(trEn.name, like), ilike(products.sku, like), ilike(trEn.summary, like))!);
  }
  if (sp.grade) {
    conds.push(sql`exists (select 1 from ${productAttributeValues} pav
      join ${attributes} a on a.id = pav.attribute_id
      where pav.product_id = ${products.id} and a.key = 'grade' and pav.value_text ilike ${sp.grade})`);
  }
  const where = and(...conds);
  const orderBy = sp.sort === "price_asc" ? [asc(products.indicativePriceMinor)]
    : sp.sort === "price_desc" ? [desc(products.indicativePriceMinor)]
    : sp.sort === "name" ? [asc(nameExpr(locale))]
    : [desc(products.id)];
  const [rows] = await db.select({ n: count() }).from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(trLoc, and(eq(trLoc.productId, products.id), eq(trLoc.locale, locale)))
    .leftJoin(trEn, and(eq(trEn.productId, products.id), eq(trEn.locale, "en")))
    .where(where);
  const items = await baseSelect(locale).where(where).orderBy(...(orderBy as SQL[])).limit(PER_PAGE).offset((page - 1) * PER_PAGE);
  const images = await primaryImages(items.map((i) => i.id));
  return { total: rows?.n ?? 0, page, perPage: PER_PAGE, items: items.map((i) => ({ ...i, imageUrl: images.get(i.id) ?? null })) };
}

function nameExpr(locale: Locale) {
  return sql`coalesce((select name from product_translations t where t.product_id = products.id and t.locale = ${locale}),
    (select name from product_translations t where t.product_id = products.id and t.locale = 'en'))`;
}

async function primaryImages(ids: number[]) {
  const map = new Map<number, string>();
  if (!ids.length) return map;
  const rows = await db.select().from(productImages).where(inArray(productImages.productId, ids));
  for (const r of rows.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sort - b.sort)) {
    if (!map.has(r.productId)) map.set(r.productId, r.url);
  }
  return map;
}

export async function getFeatured(locale: Locale, limit = 4): Promise<CardProduct[]> {
  const items = await baseSelect(locale).where(eq(products.isPublished, true)).orderBy(desc(products.id)).limit(limit);
  const images = await primaryImages(items.map((i) => i.id));
  return items.map((i) => ({ ...i, priceMinor: i.priceMinor, imageUrl: images.get(i.id) ?? null }));
}

export async function getCategories() {
  return db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.sort));
}

export async function getGradeValues() {
  const rows = await db.select({ v: productAttributeValues.valueText }).from(productAttributeValues)
    .innerJoin(attributes, and(eq(attributes.id, productAttributeValues.attributeId), eq(attributes.key, "grade")))
    .groupBy(productAttributeValues.valueText);
  return rows.map((r) => r.v).filter((v): v is string => !!v).sort();
}

export async function getProductDetail(locale: Locale, slug: string) {
  const tr = alias(productTranslations, "tr_loc2");
  const trE = alias(productTranslations, "tr_en2");
  const [row] = await db.select({
    id: products.id, slug: products.slug, sku: products.sku, family: products.family,
    unit: products.unit, priceMode: products.priceMode, priceMinor: products.indicativePriceMinor,
    currency: products.currency, demo: products.demo, stock: products.stockOnHand,
    certificate: products.certificateAvailable, categoryId: products.categoryId,
    categorySlug: categories.slug,
    categoryEn: categories.nameEn, categoryFa: categories.nameFa, categoryZh: categories.nameZh,
    name: sql<string>`coalesce(${tr.name}, ${trE.name})`,
    summary: sql<string>`coalesce(${tr.summary}, ${trE.summary})`,
    description: sql<string>`coalesce(${tr.description}, ${trE.description})`,
    apps: sql<string>`coalesce(${tr.applications}, ${trE.applications})`,
    seoTitle: sql<string>`coalesce(${tr.seoTitle}, ${trE.seoTitle})`,
    seoDescription: sql<string>`coalesce(${tr.seoDescription}, ${trE.seoDescription})`,
  }).from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(tr, and(eq(tr.productId, products.id), eq(tr.locale, locale)))
    .leftJoin(trE, and(eq(trE.productId, products.id), eq(trE.locale, "en")))
    .where(and(eq(products.slug, slug), eq(products.isPublished, true))).limit(1);
  if (!row) return null;
  const specs = await db.select({
    key: attributes.key, groupName: attributes.group, unit: attributes.unit,
    nameEn: attributes.nameEn, nameFa: attributes.nameFa, nameZh: attributes.nameZh,
    valueText: productAttributeValues.valueText, valueNumber: productAttributeValues.valueNumber,
  }).from(productAttributeValues)
    .innerJoin(attributes, eq(attributes.id, productAttributeValues.attributeId))
    .where(eq(productAttributeValues.productId, row.id))
    .orderBy(asc(attributes.group), asc(attributes.id));
  const images = await db.select().from(productImages).where(eq(productImages.productId, row.id)).orderBy(asc(productImages.sort));
  const related = await db.select({
    id: products.id, slug: products.slug, sku: products.sku, unit: products.unit, family: products.family,
    priceMode: products.priceMode, priceMinor: products.indicativePriceMinor, currency: products.currency,
    demo: products.demo, stock: products.stockOnHand,
    name: sql<string>`coalesce((select name from product_translations t where t.product_id = products.id and t.locale = ${locale}), (select name from product_translations t where t.product_id = products.id and t.locale = 'en'))`,
  }).from(products).where(and(eq(products.categoryId, row.categoryId), sql`${products.id} <> ${row.id}`, eq(products.isPublished, true))).limit(4);
  const relImages = await primaryImages(related.map((r) => r.id));
  return {
    ...row,
    specs: specs.map((s) => ({ ...s, value: s.valueText ?? s.valueNumber })),
    images,
    related: related.map((r) => ({ ...r, imageUrl: relImages.get(r.id) ?? null })),
  };
}
