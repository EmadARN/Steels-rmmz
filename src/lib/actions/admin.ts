"use server";
import { z } from "zod";
import { revalidatePath, revalidateTag } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  products,
  productTranslations,
  orders,
  rfqs,
  rfqItems,
  payments,
  userSecurity,
  settings,
} from "@/db/schema";
import { requirePermission, getSession } from "@/lib/guard";
import { audit } from "@/lib/audit";
import { canTransition, ORDER_TRANSITIONS, PAYMENT_TRANSITIONS, RFQ_TRANSITIONS } from "@/lib/states";
import type { OrderStatus } from "@/db/schema";
import { lineTotal, sumMinor } from "@/lib/money";
import { localeOf, back } from "./shared";

export async function setProductPublishedAction(formData: FormData) {
  const locale = localeOf(formData);
  const id = Number(formData.get("id"));
  const publish = formData.get("publish") === "1";
  const gate = await requirePermission("products.manage");
  if (!gate.ok) back(locale, "/products", "err=forbidden");
  await db.update(products).set({ isPublished: publish, updatedAt: new Date() }).where(eq(products.id, id));
  await audit(
    publish ? "product.publish" : "product.unpublish",
    "product",
    id,
    null,
    gate.ok ? gate.session.user.id : null,
  );
  revalidatePath(`/${locale}/catalog`);
  back(locale, "/products", "ok=saved");
}

const createSchema = z.object({
  locale: z.string(),
  sku: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[A-Za-z0-9._-]+$/),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  categoryId: z.coerce.number().int().positive(),
  family: z.string().trim().min(2).max(40),
  unit: z.string().trim().min(1).max(20),
  nameEn: z.string().trim().min(2).max(200),
  nameFa: z.string().trim().min(2).max(200),
  nameZh: z.string().trim().min(1).max(200),
  stock: z.coerce.number().int().nonnegative(),
  publish: z.string().optional(),
});
export async function createProductAction(formData: FormData) {
  const locale = localeOf(formData);
  const gate = await requirePermission("products.manage");
  if (!gate.ok) back(locale, "/products", "err=forbidden");
  const p = createSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) back(locale, "/products", "err=invalid");
  const d = p.data!;
  try {
    await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(products)
        .values({
          sku: d.sku,
          slug: d.slug,
          categoryId: d.categoryId,
          family: d.family,
          unit: d.unit,
          priceMode: "quote",
          currency: "IRR",
          stockOnHand: d.stock,
          certificateAvailable: false,
          isPublished: d.publish === "1",
          demo: false,
        })
        .returning();
      for (const [loc, name] of [
        ["en", d.nameEn],
        ["fa", d.nameFa],
        ["zh-CN", d.nameZh],
      ] as const) {
        await tx
          .insert(productTranslations)
          .values({ productId: row.id, locale: loc, name, summary: name, seoTitle: name });
      }
    });
  } catch {
    back(locale, "/products", "err=duplicate");
  }
  await audit(
    "product.create",
    "product",
    d.sku,
    { priceMode: "quote" },
    gate.ok ? gate.session.user.id : null,
  );
  revalidatePath(`/${locale}/catalog`);
  back(locale, "/products", "ok=saved");
}

export async function setOrderStatusAction(formData: FormData) {
  const locale = localeOf(formData);
  const id = Number(formData.get("id"));
  const to = String(formData.get("status")) as OrderStatus;
  const gate = await requirePermission("orders.manage");
  if (!gate.ok) back(locale, "/orders", "err=forbidden");
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order || !canTransition(ORDER_TRANSITIONS, order.status, to)) back(locale, "/orders", "err=state");
  // Only finance may confirm payment. Release reservations once on cancellation or dispatch.
  if (to === "confirmed") back(locale, "/orders", "err=state");
  const applied = await db.transaction(async (tx) => {
    const [changed] = await tx
      .update(orders)
      .set({ status: to, updatedAt: new Date() })
      .where(and(eq(orders.id, id), eq(orders.status, order.status)))
      .returning();
    if (!changed) return false;
    if (changed.rfqId && (to === "cancelled" || to === "shipped")) {
      const items = await tx.select().from(rfqItems).where(eq(rfqItems.rfqId, changed.rfqId));
      for (const item of items) {
        if (!item.productId) continue;
        const quantity = Math.ceil(Number(item.quantity));
        await tx
          .update(products)
          .set({
            stockReserved: sql`greatest(0, ${products.stockReserved} - ${quantity})`,
            ...(to === "shipped"
              ? { stockOnHand: sql`greatest(0, ${products.stockOnHand} - ${quantity})` }
              : {}),
          })
          .where(eq(products.id, item.productId));
      }
    }
    return true;
  });
  if (!applied) back(locale, "/orders", "err=state");
  await audit(
    "order.status",
    "order",
    order!.number,
    { from: order!.status, to },
    gate.ok ? gate.session.user.id : null,
  );
  back(locale, "/orders", "ok=saved");
}

export async function markRfqUnderReviewAction(formData: FormData) {
  const locale = localeOf(formData);
  const id = Number(formData.get("id"));
  const gate = await requirePermission("orders.manage");
  if (!gate.ok) back(locale, "/quotes", "err=forbidden");
  const [rfq] = await db.select().from(rfqs).where(eq(rfqs.id, id)).limit(1);
  if (rfq && canTransition(RFQ_TRANSITIONS, rfq.status, "under_review")) {
    await db
      .update(rfqs)
      .set({ status: "under_review", updatedAt: new Date() })
      .where(and(eq(rfqs.id, id), eq(rfqs.status, "submitted")));
    await audit("rfq.under_review", "rfq", rfq.number, null, gate.ok ? gate.session.user.id : null);
  }
  back(locale, "/quotes", "ok=saved");
}

export async function issueQuotationAction(formData: FormData) {
  const locale = localeOf(formData);
  const id = Number(formData.get("id"));
  const sellerNotes = String(formData.get("sellerNotes") ?? "").slice(0, 2000);
  const validDays = Number(formData.get("validDays"));
  const gate = await requirePermission("quotes.issue");
  if (!gate.ok) back(locale, "/quotes", "err=forbidden");
  const [rfq] = await db.select().from(rfqs).where(eq(rfqs.id, id)).limit(1);
  if (!rfq || !canTransition(RFQ_TRANSITIONS, rfq.status, "issued")) back(locale, "/quotes", "err=state");
  const items = await db.select().from(rfqItems).where(eq(rfqItems.rfqId, rfq.id));
  if (!items.length || !Number.isInteger(validDays) || validDays < 1 || validDays > 90)
    back(locale, "/quotes", "err=invalid");
  const lineUpdates = items.map((item) => {
    const raw = formData.get(`price_${item.id}`);
    const unitPrice = Number(raw);
    if (
      !Number.isSafeInteger(unitPrice) ||
      unitPrice <= 0 ||
      unitPrice * Number(item.quantity) >= Number.MAX_SAFE_INTEGER
    )
      back(locale, "/quotes", "err=invalid");
    const line = lineTotal(Number(item.quantity), unitPrice);
    if (line <= 0) back(locale, "/quotes", "err=invalid");
    return { item, unitPrice, line };
  });
  if (!Number.isSafeInteger(lineUpdates.reduce((sum, update) => sum + update.line, 0)))
    back(locale, "/quotes", "err=invalid");
  const total = sumMinor(lineUpdates.map((l) => l.line));
  const issued = await db.transaction(async (tx) => {
    const [changed] = await tx
      .update(rfqs)
      .set({
        status: "issued",
        totalMinor: total,
        sellerNotes,
        validUntil: new Date(Date.now() + validDays * 86_400_000),
        updatedAt: new Date(),
      })
      .where(and(eq(rfqs.id, rfq.id), eq(rfqs.status, "under_review")))
      .returning({ id: rfqs.id });
    if (!changed) return false;
    for (const { item, unitPrice, line } of lineUpdates) {
      await tx
        .update(rfqItems)
        .set({ unitPriceMinor: unitPrice, lineTotalMinor: line })
        .where(eq(rfqItems.id, item.id));
    }
    return true;
  });
  if (!issued) back(locale, "/quotes", "err=state");
  await audit("rfq.issued", "rfq", rfq.number, { total, validDays }, gate.ok ? gate.session.user.id : null);
  back(locale, "/quotes", "ok=issued");
}

const verifySchema = z.object({
  id: z.coerce.number().int().positive(),
  amountIrt: z.coerce.number().int().positive(),
  note: z.string().trim().max(500).optional(),
});
export async function markPaymentUnderVerificationAction(formData: FormData) {
  const locale = localeOf(formData);
  const gate = await requirePermission("payments.verify");
  if (!gate.ok) back(locale, "/payments", "err=forbidden");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) back(locale, "/payments", "err=invalid");
  const [payment] = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  if (!payment || !canTransition(PAYMENT_TRANSITIONS, payment.status, "under_verification"))
    back(locale, "/payments", "err=state");
  await db
    .update(payments)
    .set({ status: "under_verification", verifiedBy: gate.ok ? gate.session.user.id : null })
    .where(and(eq(payments.id, id), eq(payments.status, payment.status)));
  await audit("payment.under_verification", "payment", id, null, gate.ok ? gate.session.user.id : null);
  back(locale, "/payments", "ok=under_verification");
}

export async function verifyPaymentAction(formData: FormData) {
  const locale = localeOf(formData);
  const gate = await requirePermission("payments.verify");
  if (!gate.ok) back(locale, "/payments", "err=forbidden");
  const p = verifySchema.safeParse(Object.fromEntries(formData));
  if (!p.success) back(locale, "/payments", "err=invalid");
  const { id, amountIrt, note } = p.data!;
  const [payment] = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  if (
    !payment ||
    (!canTransition(PAYMENT_TRANSITIONS, payment.status, "verified") &&
      !canTransition(PAYMENT_TRANSITIONS, payment.status, "partially_paid"))
  )
    back(locale, "/payments", "err=state");
  const amount = Math.round(amountIrt * 1); // IRR minor = rial
  const complete = amount >= payment!.amountMinor;
  const to = complete ? "verified" : "partially_paid";
  const applied = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, payment.orderId)).for("update");
    if (
      !order ||
      !canTransition(ORDER_TRANSITIONS, order.status, "confirmed") ||
      order.totalMinor !== payment.amountMinor ||
      order.currency !== payment.currency
    )
      return false;
    const [changed] = await tx
      .update(payments)
      .set({
        status: to,
        verifiedBy: gate.ok ? gate.session.user.id : null,
        verifiedAt: complete ? new Date() : null,
        financeNote: note ?? payment.financeNote,
      })
      .where(and(eq(payments.id, id), eq(payments.status, payment.status)))
      .returning({ id: payments.id });
    if (!changed) return false;
    if (complete)
      await tx
        .update(orders)
        .set({ status: "confirmed", updatedAt: new Date() })
        .where(eq(orders.id, order.id));
    return true;
  });
  if (!applied) back(locale, "/payments", "err=state");
  await audit(
    complete ? "payment.verified" : "payment.partially_paid",
    "payment",
    id,
    { amount, note },
    gate.ok ? gate.session.user.id : null,
  );
  back(locale, "/payments", complete ? "ok=verified" : "ok=partial");
}

export async function rejectPaymentAction(formData: FormData) {
  const locale = localeOf(formData);
  const gate = await requirePermission("payments.verify");
  if (!gate.ok) back(locale, "/payments", "err=forbidden");
  const id = Number(formData.get("id"));
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, 500);
  if (!note) back(locale, "/payments", "err=note");
  const [payment] = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  if (!payment || !canTransition(PAYMENT_TRANSITIONS, payment.status, "rejected"))
    back(locale, "/payments", "err=state");
  await db
    .update(payments)
    .set({
      status: "rejected",
      financeNote: note,
      verifiedBy: gate.ok ? gate.session.user.id : null,
      verifiedAt: null,
    })
    .where(and(eq(payments.id, id), eq(payments.status, payment.status)));
  await audit("payment.rejected", "payment", id, { note }, gate.ok ? gate.session.user.id : null);
  back(locale, "/payments", "ok=rejected");
}

export async function unlockUserAction(formData: FormData) {
  const locale = localeOf(formData);
  const userId = String(formData.get("userId") ?? "");
  const gate = await requirePermission("users.unlock");
  if (!gate.ok) back(locale, "/users", "err=forbidden");
  await db
    .insert(userSecurity)
    .values({ userId, failedAttempts: 0, lockedUntil: null, lockedBy: null, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: userSecurity.userId,
      set: { failedAttempts: 0, lockedUntil: null, lockedBy: null, updatedAt: new Date() },
    });
  await audit("auth.unlock", "user", userId, null, gate.ok ? gate.session.user.id : null);
  back(locale, "/users", "ok=unlocked");
}

const settingsSchema = z.record(z.string(), z.string().max(2000));
export async function updateSettingsAction(formData: FormData) {
  const locale = localeOf(formData);
  const gate = await requirePermission("settings.manage");
  if (!gate.ok) back(locale, "/settings", "err=forbidden");
  const session = await getSession();
  const allowed = [
    "company.name",
    "contact.email",
    "contact.phone",
    "contact.address",
    "bank.name",
    "bank.iban",
    "bank.holder",
    "bank.note",
  ];
  const raw = Object.fromEntries([...formData.entries()].filter(([k]) => k !== "locale")) as Record<
    string,
    string
  >;
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) back(locale, "/settings", "err=invalid");
  await db.transaction(async (tx) => {
    for (const key of allowed) {
      if (!(key in parsed.data!)) continue;
      const value = parsed.data![key].trim();
      await tx
        .insert(settings)
        .values({
          key,
          value,
          group: key.startsWith("bank") ? "bank" : key.startsWith("contact") ? "contact" : "company",
        })
        .onConflictDoUpdate({ target: settings.key, set: { value } });
    }
  });
  await audit("settings.update", "settings", "site", { keys: allowed }, session?.user.id ?? null);
  revalidateTag("settings", "max");
  back(locale, "/settings", "ok=saved");
}
