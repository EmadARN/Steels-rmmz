"use server";

import { customSchema, customSku } from "@/lib/custom-order";
import { z } from "zod";
import { and, eq, inArray, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { products, rfqs, rfqItems, productTranslations } from "@/db/schema";
import { readCartState, writeCart } from "@/lib/cart";
import { getSession } from "@/lib/guard";
import { customKeys, validQuantity } from "@/lib/quantity";
import { audit } from "@/lib/audit";
import { storefrontProducts } from "@/lib/storefront-publication";
import { rfqReceiptPath } from "@/lib/rfq-receipt";

const fields = ["name", "email", "phone", "company", "note", ...customKeys] as const;
type RfqField = (typeof fields)[number];

const schema = z.object({
  locale: z.enum(["en", "fa", "zh-CN"]),
  requestKey: z.uuid(),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[+]?[0-9۰-۹٠-٩ ().-]+$/)
    .refine((value) => value.replace(/[^0-9۰-۹٠-٩]/g, "").length >= 5),
  company: z.string().trim().max(160),
  note: z.string().trim().max(2000),
});

export type RfqState = {
  error?: "invalid_input" | "empty_cart" | "changed_cart" | "server_error";
  invalid?: RfqField[];
  values?: Partial<Record<RfqField, string>>;
};

export async function createRfq(_prev: RfqState, formData: FormData): Promise<RfqState> {
  const values = Object.fromEntries(
    fields.map((field) => [field, String(formData.get(field) ?? "").slice(0, 2001)]),
  );
  const parsed = schema.safeParse({
    locale: formData.get("locale"),
    requestKey: formData.get("requestKey"),
    ...values,
  });
  const custom = formData.get("kind") === "custom" ? customSchema.safeParse(values) : null;
  if (custom && !custom.success) {
    const invalid = fields.filter((field) => custom.error.issues.some((issue) => issue.path[0] === field));
    return { error: "invalid_input", values, invalid };
  }
  const spec = custom?.data;
  if (!parsed.success) {
    const invalid = fields.filter((field) => parsed.error.issues.some(({ path }) => path[0] === field));
    return { error: "invalid_input", values, invalid };
  }
  const { locale, requestKey, name, email, phone, company, note } = parsed.data;

  let saved;
  try {
    const [{ items, requestKey: currentKey }, session] = await Promise.all([readCartState(), getSession()]);
    const userId = session?.user.id ?? null;
    saved = await db.transaction(async (tx) => {
      // Allocate the human-readable reference and resolve repeat submissions in the same transaction.
      await tx.execute(sql`select pg_advisory_xact_lock(5281, 1)`);
      const [existing] = await tx
        .select({ number: rfqs.number, userId: rfqs.userId, guestEmail: rfqs.guestEmail })
        .from(rfqs)
        .where(eq(rfqs.submissionKey, requestKey));
      if (existing) {
        const sameCustomer = userId
          ? existing.userId === userId
          : !existing.userId && existing.guestEmail?.toLowerCase() === email.toLowerCase();
        return sameCustomer
          ? { number: existing.number, clearCart: !spec && requestKey === currentKey }
          : ({ error: "changed_cart" } as const);
      }
      const lines: Omit<typeof rfqItems.$inferInsert, "rfqId">[] = [];
      if (spec) {
        lines.push({
          productId: null,
          skuSnapshot: customSku,
          nameSnapshot: [spec.material, spec.grade, spec.dimensions].join(" · "),
          quantity: String(spec.quantity),
          unit: spec.unit,
          unitPriceMinor: null,
          lineTotalMinor: null,
        });
      } else {
        if (!items.length) return { error: "empty_cart" } as const;
        if (currentKey && currentKey !== requestKey) return { error: "changed_cart" } as const;

        const quantities = new Map(items.map(({ productId, qty }) => [productId, qty]));
        const rows = await tx
          .select({
            id: products.id,
            currency: products.currency,
            sku: products.sku,
            unit: products.unit,
            name: productTranslations.name,
          })
          .from(products)
          .leftJoin(
            productTranslations,
            and(eq(productTranslations.productId, products.id), eq(productTranslations.locale, locale)),
          )
          .where(and(inArray(products.id, [...quantities.keys()]), storefrontProducts));
        if (
          rows.length !== quantities.size ||
          rows.some((p) => !validQuantity(quantities.get(p.id)!, p.unit) || p.currency !== "IRR")
        )
          return { error: "changed_cart" } as const;
        for (const product of rows) {
          const qty = quantities.get(product.id)!;
          lines.push({
            productId: product.id,
            nameSnapshot: product.name ?? `#${product.id}`,
            skuSnapshot: product.sku,
            quantity: String(qty),
            unit: product.unit,
            unitPriceMinor: null,
            lineTotalMinor: null,
          });
        }
      }

      const [{ next }] = await tx
        .select({
          next: sql<string>`coalesce(max(split_part(${rfqs.number}, '-', 3)::bigint), 0) + 1`,
        })
        .from(rfqs)
        .where(sql`${rfqs.number} ~ '^RFQ-[0-9]{4}-[0-9]+$'`);
      const number = `RFQ-${new Date().getFullYear()}-${String(next).padStart(5, "0")}`;
      const [rfq] = await tx
        .insert(rfqs)
        .values({
          number,
          submissionKey: requestKey,
          userId,
          guestName: name,
          guestEmail: email,
          guestPhone: phone,
          companyName: company || null,
          note: note || null,
          status: "submitted",
          currency: "IRR",
        })
        .returning({ id: rfqs.id });
      await tx.insert(rfqItems).values(lines.map((line) => ({ rfqId: rfq.id, ...line })));
      return { number, clearCart: !spec, audit: { lines: lines.length, userId } };
    });
  } catch (err) {
    console.error("[rfq] create failed", err instanceof Error ? err.name : "unknown");
    return { error: "server_error", values };
  }

  if (!saved.number) return { error: saved.error, values };
  if (saved.audit)
    await audit("rfq.created", "rfq", saved.number, { lines: saved.audit.lines }, saved.audit.userId);
  if (saved.clearCart) await writeCart([]);
  redirect(rfqReceiptPath(locale, saved.number));
}
