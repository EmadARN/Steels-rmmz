import "dotenv/config";
import { db } from "./index";
import {
  roles,
  permissions,
  rolePermissions,
  categories,
  attributes,
  products,
  productTranslations,
  productAttributeValues,
  productImages,
  settings,
  faqs,
  cmsPages,
} from "./schema";
import { CATEGORIES, ATTRIBUTES, DEMO_PRODUCTS } from "./seed-data";
import { productFamilies } from "../lib/product-families";

const ROLES: Array<[string, string, string]> = [
  ["super_admin", "Super Administrator", "Full access"],
  ["admin", "Administrator", "Full access except bootstrap"],
  ["sales", "Sales", "Orders, quotations, customers"],
  ["finance", "Finance", "Payment verification"],
  ["content_editor", "Content Editor", "Pages, FAQs, blog"],
  ["seo_manager", "SEO Manager", "Metadata, redirects, sitemap"],
  ["warehouse", "Warehouse", "Inventory visibility"],
  ["customer", "Customer", "Storefront account"],
];
const PERMS = [
  "dashboard.view",
  "products.view",
  "products.manage",
  "orders.view",
  "orders.manage",
  "quotes.issue",
  "payments.verify",
  "users.manage",
  "users.unlock",
  "cms.manage",
  "seo.manage",
  "settings.manage",
  "audit.view",
  "contacts.view",
];
const ROLE_PERMS: Record<string, string[]> = {
  super_admin: PERMS,
  admin: PERMS,
  sales: ["dashboard.view", "products.view", "orders.view", "orders.manage", "quotes.issue", "contacts.view"],
  finance: ["dashboard.view", "orders.view", "payments.verify"],
  content_editor: ["dashboard.view", "products.view", "cms.manage", "contacts.view"],
  seo_manager: ["dashboard.view", "products.view", "seo.manage"],
  warehouse: ["dashboard.view", "products.view", "orders.view"],
  customer: [],
};

async function main() {
  for (const [key, name, description] of ROLES) {
    await db.insert(roles).values({ key, name, description }).onConflictDoNothing();
  }
  for (const key of PERMS) {
    await db.insert(permissions).values({ key }).onConflictDoNothing();
  }
  const allRoles = await db.select().from(roles);
  const allPerms = await db.select().from(permissions);
  const permId = new Map(allPerms.map((p) => [p.key, p.id]));
  for (const role of allRoles) {
    for (const p of ROLE_PERMS[role.key] ?? []) {
      await db
        .insert(rolePermissions)
        .values({ roleId: role.id, permissionId: permId.get(p)! })
        .onConflictDoNothing();
    }
  }

  for (const c of CATEGORIES) {
    await db
      .insert(categories)
      .values({ ...c, slug: c.slug })
      .onConflictDoNothing();
  }
  for (const a of ATTRIBUTES) {
    await db
      .insert(attributes)
      .values({ ...a })
      .onConflictDoNothing();
  }
  const catRows = await db.select().from(categories);
  const attrRows = await db.select().from(attributes);
  const catId = new Map(catRows.map((c) => [c.slug, c.id]));
  const attrId = new Map(attrRows.map((a) => [a.key, a.id]));
  const images = new Map<string, string>(
    Object.values(productFamilies).map(({ category, image }) => [category, image]),
  );

  for (const p of DEMO_PRODUCTS) {
    const [row] = await db
      .insert(products)
      .values({
        sku: p.sku,
        slug: p.slug,
        categoryId: catId.get(p.category)!,
        family: p.family,
        unit: p.unit,
        priceMode: "quote",
        currency: "IRR",
        stockOnHand: p.stock,
        certificateAvailable: false,
        isPublished: true,
        demo: true,
      })
      .onConflictDoNothing()
      .returning();
    if (!row) continue;
    const tr = [
      ["en", p.nameEn, p.summaryEn],
      ["fa", p.nameFa, p.summaryFa],
      ["zh-CN", p.nameZh, p.summaryZh],
    ] as const;
    for (const [locale, name, summary] of tr) {
      await db
        .insert(productTranslations)
        .values({
          productId: row.id,
          locale,
          name,
          summary,
          description: summary,
          seoTitle: name,
          seoDescription: summary,
        })
        .onConflictDoNothing();
    }
    for (const [key, value] of Object.entries(p.attrs)) {
      const aid = attrId.get(key);
      if (aid) {
        await db
          .insert(productAttributeValues)
          .values({
            productId: row.id,
            attributeId: aid,
            valueText: typeof value === "string" ? value : null,
            valueNumber: typeof value === "number" ? String(value) : null,
          })
          .onConflictDoNothing();
      }
    }
    await db
      .insert(productImages)
      .values({
        productId: row.id,
        url: images.get(p.category)!,
        alt: p.nameEn,
        sort: 0,
        isPrimary: true,
      })
      .onConflictDoNothing();
  }

  const settingsSeed: Array<[string, string, string]> = [
    ["company.name", "Industrial B2B Steel", "company"],
    ["company.currency", "IRR", "company"],
    ["contact.email", "", "contact"],
    ["contact.phone", "", "contact"],
    ["contact.address", "", "contact"],
    ["bank.name", "", "bank"],
    ["bank.iban", "", "bank"],
    ["bank.holder", "", "bank"],
    ["bank.note", "", "bank"],
  ];
  for (const [key, value, group] of settingsSeed) {
    await db.insert(settings).values({ key, value, group }).onConflictDoNothing();
  }

  const faqRows = [
    [
      "How is payment handled?",
      "پرداخت چگونه انجام می‌شود؟",
      "付款如何进行？",
      "Payment is by bank transfer against a proforma invoice; our finance team verifies receipt before any order processing.",
      "پرداخت از طریق واریز بانکی در برابر پیش‌فاکتور انجام می‌شود؛ تیم مالی ما پس از تأیید وصول وجه، سفارش را وارد مرحله پردازش می‌کند.",
      "通过对等形式发票的银行转账付款；我们的财务团队在订单进入处理前核实到账。",
    ],
    [
      "Do products ship with certificates?",
      "آیا محصولات با گواهینامه ارسال می‌شوند؟",
      "产品是否随附证书？",
      "Mill certificates are provided only when they exist for the specific product; availability is shown per product page.",
      "گواهینامه متریال فقط در صورتی ارائه می‌شود که برای همان محصول موجود باشد؛ وضعیت آن در صفحه هر محصول نمایش داده می‌شود.",
      "仅在特定产品确有材质证书时才提供；该信息显示在每个产品页面上。",
    ],
    [
      "Can I request a formal quotation?",
      "آیا می‌توانم پیش‌فاکتور رسمی درخواست کنم؟",
      "可以申请正式报价吗？",
      "Yes — add items to your cart and submit an RFQ; the sales team issues a quotation with validity period and terms.",
      "بله — اقلام را به سبد اضافه و درخواست استعلام ثبت کنید؛ تیم فروش پیش‌فاکتور را با مهلت اعتبار و شرایط صادر می‌کند.",
      "当然可以——将商品加入购物车并提交询价；销售团队会出具附有效期与条款的报价单。",
    ],
  ] as const;
  const existingFaqs = await db.select({ id: faqs.id }).from(faqs);
  if (existingFaqs.length === 0) {
    let sort = 1;
    for (const [qEn, qFa, qZh, aEn, aFa, aZh] of faqRows) {
      await db.insert(faqs).values({
        questionEn: qEn,
        questionFa: qFa,
        questionZh: qZh,
        answerEn: aEn,
        answerFa: aFa,
        answerZh: aZh,
        sort: sort++,
      });
    }
  }

  await db
    .insert(cmsPages)
    .values([
      {
        slug: "about",
        titleEn: "About Us",
        titleFa: "درباره ما",
        titleZh: "关于我们",
        bodyEn: "Content for this page is managed from the admin dashboard.",
        bodyFa: "محتوای این صفحه از طریق داشبورد مدیریت ویرایش می‌شود.",
        bodyZh: "此页面的内容由后台管理系统维护。",
      },
      {
        slug: "contact",
        titleEn: "Contact Us",
        titleFa: "تماس با ما",
        titleZh: "联系我们",
        bodyEn: "Content for this page is managed from the admin dashboard.",
        bodyFa: "محتوای این صفحه از طریق داشبورد مدیریت ویرایش می‌شود.",
        bodyZh: "此页面的内容由后台管理系统维护。",
      },
    ])
    .onConflictDoNothing();

  console.log("SEED OK");
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
