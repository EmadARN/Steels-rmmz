import "server-only";
import { cache } from "react";
import { alias } from "drizzle-orm/pg-core";
import { and, asc, desc, eq, gt, ilike, or, count, sql, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  products,
  productTranslations,
  categories,
  productAttributeValues,
  attributes,
  productImages,
} from "@/db/schema";
import { INTL_LOCALE, type Locale } from "@/i18n";
import type { CardProduct } from "@/components/product/product-card";
import { storefrontProducts } from "./storefront-publication";
import { catalogImage, pipeCategories } from "./product-families";

const trLoc = alias(productTranslations, "tr_loc");
const trEn = alias(productTranslations, "tr_en");
const searchSource = "يك٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹\u200c٫";
const searchTarget = "یک01234567890123456789 .";

export const CATALOG_FACETS = [
  "material",
  "grade",
  "standard",
  "thickness_mm",
  "width_mm",
  "length_mm",
  "diameter_mm",
  "od_mm",
  "schedule",
  "finish",
  "manufacturing_method",
] as const;
type CatalogFacet = (typeof CATALOG_FACETS)[number];
export type SearchParams = {
  q?: string;
  category?: string;
  grade?: string;
  sort?: string;
  page?: number;
  availability?: string;
  facets?: Partial<Record<CatalogFacet, string>>;
};
const PER_PAGE = 12;

function normalized(value: unknown) {
  return sql`translate(normalize(${value}, NFC), ${searchSource}, ${searchTarget})`;
}

function termPattern(term: string) {
  const value = Array.from(term, (character) => {
    const index = searchSource.indexOf(character);
    return index >= 0 ? searchTarget[index] : character;
  }).join("");
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

function baseSelect(locale: Locale) {
  const name = sql<string>`coalesce(${trLoc.name}, ${trEn.name})`;
  return db
    .select({
      id: products.id,
      slug: products.slug,
      sku: products.sku,
      family: products.family,
      unit: products.unit,
      stock: sql<number>`greatest(0, ${products.stockOnHand} - ${products.stockReserved})`,
      certificate: products.certificateAvailable,
      name,
      summary: sql<string>`coalesce(${trLoc.summary}, ${trEn.summary})`,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(trLoc, and(eq(trLoc.productId, products.id), eq(trLoc.locale, locale)))
    .leftJoin(trEn, and(eq(trEn.productId, products.id), eq(trEn.locale, "en")));
}

export async function searchProducts(locale: Locale, sp: SearchParams) {
  const requestedPage = sp.page !== undefined && Number.isSafeInteger(sp.page) && sp.page > 0 ? sp.page : 1;
  const conds = [storefrontProducts];
  if (sp.category)
    conds.push(
      sp.category === pipeCategories[0]
        ? inArray(categories.slug, pipeCategories)
        : eq(categories.slug, sp.category),
    );
  if (sp.availability === "in_stock") conds.push(gt(products.stockOnHand, products.stockReserved));
  const terms =
    sp.q
      ?.slice(0, 160)
      .normalize("NFC")
      .split(/[\s\u200c]+/)
      .filter(Boolean)
      .slice(0, 10) ?? [];
  for (const term of terms) {
    const like = termPattern(term);
    conds.push(
      or(
        ilike(normalized(trLoc.name), like),
        ilike(normalized(trEn.name), like),
        ilike(normalized(trLoc.summary), like),
        ilike(normalized(trEn.summary), like),
        ilike(normalized(products.sku), like),
        ilike(normalized(categories.nameEn), like),
        ilike(normalized(categories.nameFa), like),
        ilike(normalized(categories.nameZh), like),
        sql`exists (select 1 from ${productTranslations} tr
        where tr.product_id = ${products.id} and tr.locale not in (${locale}, 'en')
        and (${normalized(sql`tr.name`)} ilike ${like} or ${normalized(sql`tr.summary`)} ilike ${like}))`,
        sql`exists (select 1 from ${productAttributeValues} pav
        where pav.product_id = ${products.id}
        and ${normalized(sql`coalesce(pav.value_text, trim_scale(pav.value_number)::text)`)} ilike ${like})`,
      )!,
    );
  }
  for (const key of CATALOG_FACETS) {
    const value = sp.facets?.[key] || (key === "grade" ? sp.grade : undefined);
    if (!value) continue;
    conds.push(sql`exists (select 1 from ${productAttributeValues} pav
      join ${attributes} a on a.id = pav.attribute_id
      where pav.product_id = ${products.id} and a.key = ${key}
      and lower(coalesce(pav.value_text, trim_scale(pav.value_number)::text)) = lower(${value}))`);
  }
  const where = and(...conds);
  const orderBy = sp.sort === "name" ? [asc(nameExpr(locale)), asc(products.id)] : [desc(products.id)];
  const [rows] = await db
    .select({ n: count() })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(trLoc, and(eq(trLoc.productId, products.id), eq(trLoc.locale, locale)))
    .leftJoin(trEn, and(eq(trEn.productId, products.id), eq(trEn.locale, "en")))
    .where(where);
  const page = Math.min(requestedPage, Math.max(1, Math.ceil((rows?.n ?? 0) / PER_PAGE)));
  const items = await baseSelect(locale)
    .where(where)
    .orderBy(...orderBy)
    .limit(PER_PAGE)
    .offset((page - 1) * PER_PAGE);
  return { total: rows?.n ?? 0, page, perPage: PER_PAGE, items: await decorateCards(items, locale) };
}

function nameExpr(locale: Locale) {
  return sql`coalesce((select name from product_translations t where t.product_id = products.id and t.locale = ${locale}),
    (select name from product_translations t where t.product_id = products.id and t.locale = 'en'))`;
}

// One batched attribute query per list, regardless of the number of cards.
async function cardSpecs(ids: number[], locale: Locale) {
  const map = new Map<number, NonNullable<CardProduct["specs"]>>();
  if (!ids.length) return map;
  const rows = await db
    .select({
      id: productAttributeValues.productId,
      key: attributes.key,
      unit: attributes.unit,
      label: { fa: attributes.nameFa, en: attributes.nameEn, "zh-CN": attributes.nameZh }[locale],
      text: productAttributeValues.valueText,
      numeric: productAttributeValues.valueNumber,
    })
    .from(productAttributeValues)
    .innerJoin(attributes, eq(attributes.id, productAttributeValues.attributeId))
    .where(inArray(productAttributeValues.productId, ids))
    .orderBy(asc(attributes.id));
  const format = new Intl.NumberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 6 });
  for (const row of rows) {
    const raw = row.text ?? (row.numeric == null ? "" : format.format(Number(row.numeric)));
    if (!raw) continue;
    const specs = map.get(row.id) ?? [];
    specs.push({
      key: row.key,
      label: row.label,
      value: row.unit && row.text == null ? `${raw} ${row.unit}` : raw,
    });
    map.set(row.id, specs);
  }
  return map;
}

async function decorateCards<T extends { id: number }>(items: T[], locale: Locale) {
  const ids = items.map((item) => item.id);
  const [images, specs] = await Promise.all([primaryImages(ids), cardSpecs(ids, locale)]);
  return items.map((item) => ({
    ...item,
    imageUrl: images.get(item.id) ?? null,
    specs: specs.get(item.id) ?? [],
  }));
}

export async function primaryImages(ids: number[]) {
  const map = new Map<number, string>();
  if (!ids.length) return map;
  const rows = await db.select().from(productImages).where(inArray(productImages.productId, ids));
  for (const r of rows.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sort - b.sort)) {
    if (!map.has(r.productId)) map.set(r.productId, catalogImage(r.url));
  }
  return map;
}

export async function getFeatured(locale: Locale, limit = 4): Promise<CardProduct[]> {
  const items = await baseSelect(locale).where(storefrontProducts).orderBy(desc(products.id)).limit(limit);
  return decorateCards(items, locale);
}

export const getCategories = cache(async function getCategories() {
  return db
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.isActive, true),
        sql`exists (select 1 from ${products} where ${products.categoryId} = ${categories.id} and ${storefrontProducts})`,
      ),
    )
    .orderBy(asc(categories.sort));
});

export async function getCategoryImages() {
  const rows = await db
    .selectDistinctOn([products.categoryId], { categoryId: products.categoryId, url: productImages.url })
    .from(products)
    .innerJoin(productImages, eq(productImages.productId, products.id))
    .where(storefrontProducts)
    .orderBy(
      asc(products.categoryId),
      desc(productImages.isPrimary),
      asc(productImages.sort),
      asc(productImages.id),
    );
  const images = new Map<number, string>();
  const used = new Set<string>();
  for (const { categoryId, url } of rows) {
    const image = catalogImage(url);
    if (used.has(image)) continue;
    images.set(categoryId, image);
    used.add(image);
  }
  return images;
}

export async function getCatalogFacets() {
  const value = sql<
    string | null
  >`coalesce(${productAttributeValues.valueText}, trim_scale(${productAttributeValues.valueNumber})::text)`;
  const rows = await db
    .selectDistinct({
      key: attributes.key,
      nameEn: attributes.nameEn,
      nameFa: attributes.nameFa,
      nameZh: attributes.nameZh,
      unit: attributes.unit,
      value,
    })
    .from(productAttributeValues)
    .innerJoin(attributes, eq(attributes.id, productAttributeValues.attributeId))
    .innerJoin(products, eq(products.id, productAttributeValues.productId))
    .where(and(inArray(attributes.key, [...CATALOG_FACETS]), storefrontProducts));
  const values = new Map<
    string,
    { key: string; nameEn: string; nameFa: string; nameZh: string; unit: string | null; choices: string[] }
  >();
  for (const { value, ...attribute } of rows) {
    if (!value) continue;
    const group = values.get(attribute.key);
    if (group) group.choices.push(value);
    else values.set(attribute.key, { ...attribute, choices: [value] });
  }
  return CATALOG_FACETS.flatMap((key) => {
    const group = values.get(key);
    if (!group) return [];
    group.choices.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    return [group];
  });
}

export const getProductDetail = cache(async function getProductDetail(locale: Locale, slug: string) {
  const tr = alias(productTranslations, "tr_loc2");
  const trE = alias(productTranslations, "tr_en2");
  const [row] = await db
    .select({
      id: products.id,
      slug: products.slug,
      sku: products.sku,
      family: products.family,
      unit: products.unit,
      stock: sql<number>`greatest(0, ${products.stockOnHand} - ${products.stockReserved})`,
      certificate: products.certificateAvailable,
      datasheetUrl: products.datasheetUrl,
      categoryId: products.categoryId,
      categorySlug: categories.slug,
      categoryEn: categories.nameEn,
      categoryFa: categories.nameFa,
      categoryZh: categories.nameZh,
      unverified: products.demo,
      name: sql<string>`coalesce(${tr.name}, ${trE.name})`,
      summary: sql<string>`coalesce(${tr.summary}, ${trE.summary})`,
      description: sql<string>`coalesce(${tr.description}, ${trE.description})`,
      apps: sql<string>`coalesce(${tr.applications}, ${trE.applications})`,
      seoTitle: sql<string>`coalesce(${tr.seoTitle}, ${trE.seoTitle})`,
      seoDescription: sql<string>`coalesce(${tr.seoDescription}, ${trE.seoDescription})`,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(tr, and(eq(tr.productId, products.id), eq(tr.locale, locale)))
    .leftJoin(trE, and(eq(trE.productId, products.id), eq(trE.locale, "en")))
    .where(and(eq(products.slug, slug), storefrontProducts))
    .limit(1);
  if (!row) return null;
  const [specs, images, related] = await Promise.all([
    db
      .select({
        key: attributes.key,
        groupName: attributes.group,
        unit: attributes.unit,
        nameEn: attributes.nameEn,
        nameFa: attributes.nameFa,
        nameZh: attributes.nameZh,
        valueText: productAttributeValues.valueText,
        valueNumber: productAttributeValues.valueNumber,
      })
      .from(productAttributeValues)
      .innerJoin(attributes, eq(attributes.id, productAttributeValues.attributeId))
      .where(eq(productAttributeValues.productId, row.id))
      .orderBy(asc(attributes.group), asc(attributes.id)),
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, row.id))
      .orderBy(asc(productImages.sort), asc(productImages.id)),
    db
      .select({
        id: products.id,
        slug: products.slug,
        sku: products.sku,
        unit: products.unit,
        family: products.family,
        stock: sql<number>`greatest(0, ${products.stockOnHand} - ${products.stockReserved})`,
        name: sql<string>`coalesce((select name from product_translations t where t.product_id = products.id and t.locale = ${locale}), (select name from product_translations t where t.product_id = products.id and t.locale = 'en'))`,
      })
      .from(products)
      .where(
        and(eq(products.categoryId, row.categoryId), sql`${products.id} <> ${row.id}`, storefrontProducts),
      )
      .orderBy(desc(products.id))
      .limit(4),
  ]);
  return {
    ...row,
    specs: specs.map((s) => ({ ...s, value: s.valueText ?? s.valueNumber })),
    images: images.map((image) => ({ ...image, url: catalogImage(image.url) })),
    related: await decorateCards(related, locale),
  };
});
