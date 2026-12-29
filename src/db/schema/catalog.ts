import {
  pgTable,
  text,
  boolean,
  timestamp,
  integer,
  numeric,
  bigint,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: text("slug").notNull().unique(),
  parentId: integer("parent_id"),
  sort: integer("sort").notNull().default(0),
  nameEn: text("name_en").notNull(),
  nameFa: text("name_fa").notNull(),
  nameZh: text("name_zh").notNull(),
  descriptionEn: text("description_en"),
  descriptionFa: text("description_fa"),
  descriptionZh: text("description_zh"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attributes = pgTable("attributes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  key: text("key").notNull().unique(),
  group: text("group").notNull().default("general"),
  dataType: text("data_type").notNull().default("text"), // text | number | enum
  unit: text("unit"),
  nameEn: text("name_en").notNull(),
  nameFa: text("name_fa").notNull(),
  nameZh: text("name_zh").notNull(),
});

export const products = pgTable(
  "products",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    sku: text("sku").notNull().unique(),
    slug: text("slug").notNull().unique(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    family: text("family"),
    unit: text("unit").notNull().default("kg"),
    priceMode: text("price_mode").notNull().default("quote"), // quote | indicative
    indicativePriceMinor: bigint("indicative_price_minor", { mode: "number" }),
    currency: text("currency").notNull().default("IRR"),
    stockOnHand: integer("stock_on_hand").notNull().default(0),
    stockReserved: integer("stock_reserved").notNull().default(0),
    certificateAvailable: boolean("certificate_available").notNull().default(false),
    datasheetUrl: text("datasheet_url"),
    isPublished: boolean("is_published").notNull().default(false),
    demo: boolean("demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.categoryId), index("products_published_idx").on(t.isPublished)],
);

export const productTranslations = pgTable(
  "product_translations",
  {
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(), // en | fa | zh-CN
    name: text("name").notNull(),
    summary: text("summary"),
    description: text("description"),
    applications: text("applications"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
  },
  (t) => [uniqueIndex("product_translations_uniq").on(t.productId, t.locale)],
);

export const productAttributeValues = pgTable(
  "product_attribute_values",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    attributeId: integer("attribute_id")
      .notNull()
      .references(() => attributes.id, { onDelete: "cascade" }),
    valueText: text("value_text"),
    valueNumber: numeric("value_number", { precision: 14, scale: 4 }),
  },
  (t) => [uniqueIndex("pav_uniq").on(t.productId, t.attributeId)],
);

export const productImages = pgTable("product_images", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: text("alt").notNull().default(""),
  sort: integer("sort").notNull().default(0),
  isPrimary: boolean("is_primary").notNull().default(false),
});
