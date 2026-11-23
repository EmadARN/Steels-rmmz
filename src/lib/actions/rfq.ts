"use server";
import { z } from "zod";
import { inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, rfqs, rfqItems, productTranslations } from "@/db/schema";
import { readCart, writeCart } from "@/lib/cart";
import { getSession } from "@/lib/guard";
import { lineTotal, sumMinor } from "@/lib/money";
import { audit } from "@/lib/audit";
import { redirect } from "next/navigation";

const schema = z.object({
  locale: z.enum(["en", "fa", "zh-CN"]),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(5).max(40),
  company: z.string().trim().max(160).optional(),
  note: z.string().trim().max(2000).optional(),
});

export type RfqState = { error?: string };

export async function createRfq(_prev: RfqState, formData: FormData): Promise<RfqState> {
  const parsed = schema.safeParse({
    locale: formData.get("locale"),
    name: formData.get("name"), email: formData.get("email"), phone: formData.get("phone"),
    company: formData.get("company") || undefined, note: formData.get("note") || undefined,
  });
  if (!parsed.success) return { error: "invalid_input" };
  const { locale, name, email, phone, company, note } = parsed.data;
  const cart = await readCart();
  if (cart.length === 0) return { error: "empty_cart" };
  const ids = cart.map((i) => i.productId);
  const prows = await db.select().from(products).where(inArray(products.id, ids));
  const valid = prows.filter((p) => p.isPublished);
  if (valid.length === 0) return { error: "empty_cart" };
  const session = await getSession();
  const trRows = await db.select().from(productTranslations).where(inArray(productTranslations.productId, valid.map((p) => p.id)));
  const nameOf = (id: number) => trRows.find((r) => r.productId === id && r.locale === "en")?.name ?? `#${id}`;
  const lines = valid.map((p) => {
    const qty = cart.find((c) => c.productId === p.id)!.qty;
    const unitPrice = p.priceMode === "indicative" ? p.indicativePriceMinor : null;
    return { productId: p.id, nameSnapshot: nameOf(p.id), skuSnapshot: p.sku, quantity: qty, unit: p.unit, unitPriceMinor: unitPrice, lineTotalMinor: unitPrice != null ? lineTotal(qty, unitPrice) : null };
  });
  const total = sumMinor(lines.map((l) => l.lineTotalMinor));
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(rfqs);
      const number = `RFQ-${year}-${String(n + 1 + attempt).padStart(5, "0")}`;
      await db.transaction(async (tx) => {
        const [rfq] = await tx.insert(rfqs).values({
          number, userId: session?.user.id ?? null,
          guestName: session ? null : name, guestEmail: session ? null : email, guestPhone: session ? null : phone,
          companyName: company ?? null, note: note ?? null, status: "submitted", currency: "IRR", totalMinor: total,
        }).returning();
        await tx.insert(rfqItems).values(lines.map((l) => ({ rfqId: rfq.id, ...l, quantity: String(l.quantity) })));
      });
      await audit("rfq.created", "rfq", number, { lines: lines.length, total }, session?.user.id ?? null);
      await writeCart([]);
      redirect(`/${locale}/rfq/success?n=${encodeURIComponent(number)}`);
    } catch (err) {
      if (err && typeof err === "object" && "digest" in err) throw err; // redirect
      console.error("[rfq] create failed", err);
    }
  }
  return { error: "server_error" };
}
