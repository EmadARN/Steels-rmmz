import "dotenv/config";
import { sql } from "drizzle-orm";
import { db } from "../src/db";

const REQUIRED = [
  "user",
  "session",
  "account",
  "verification",
  "roles",
  "permissions",
  "role_permissions",
  "user_roles",
  "user_security",
  "audit_events",
  "categories",
  "attributes",
  "products",
  "product_translations",
  "product_attribute_values",
  "product_images",
  "rfqs",
  "rfq_items",
  "orders",
  "payments",
  "payment_documents",
  "settings",
  "cms_pages",
  "faqs",
  "contact_requests",
];

async function main() {
  const rows = await db.execute<{ table_name: string }>(
    sql`select table_name from information_schema.tables where table_schema='public'`,
  );
  const present = new Set(rows.rows.map((r) => r.table_name));
  const missing = REQUIRED.filter((t) => !present.has(t));
  console.log(`tables present: ${present.size}, required: ${REQUIRED.length}`);
  if (missing.length) {
    console.error("MISSING TABLES:", missing.join(", "), "— run npm run db:migrate first");
    process.exit(1);
  }
  const u = (await db.execute<{ n: number }>(sql`select count(*)::int as n from products`)).rows[0];
  const r = (await db.execute<{ n: number }>(sql`select count(*)::int as n from roles`)).rows[0];
  const p = (await db.execute<{ n: number }>(sql`select count(*)::int as n from permissions`)).rows[0];
  console.log(`products: ${u.n}, roles: ${r.n}, permissions: ${p.n}`);
  if (Number(r.n) === 0 || Number(p.n) === 0) {
    console.error("seed missing: roles/permissions empty");
    process.exit(1);
  }
  console.log("DB VERIFY OK");
  process.exit(0);
}
main().catch((e) => {
  console.error("DB VERIFY FAILED:", e.message);
  process.exit(1);
});
