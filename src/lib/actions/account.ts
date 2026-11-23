"use server";
import { eq, and, sql } from "drizzle-orm";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { rfqs, orders, payments, paymentDocuments, products, rfqItems } from "@/db/schema";
import { getSession } from "@/lib/guard";
import { audit } from "@/lib/audit";
import { canTransition, RFQ_TRANSITIONS } from "@/lib/states";

export async function acceptQuotationAction(formData: FormData) {
  const locale = String(formData.get("locale") ?? "en");
  const rfqId = Number(formData.get("rfqId"));
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const [rfq] = await db.select().from(rfqs).where(and(eq(rfqs.id, rfqId), eq(rfqs.userId, session.user.id))).limit(1);
  if (!rfq) redirect(`/${locale}/account?err=notfound`);
  if (!canTransition(RFQ_TRANSITIONS, rfq.status, "accepted")) redirect(`/${locale}/account?err=state`);
  if (rfq.validUntil && rfq.validUntil.getTime() < Date.now()) redirect(`/${locale}/account?err=expired`);
  const year = new Date().getFullYear();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(orders);
  const number = `ORD-${year}-${String(n + 1).padStart(5, "0")}`;
  await db.transaction(async (tx) => {
    await tx.update(rfqs).set({ status: "accepted", updatedAt: new Date() }).where(eq(rfqs.id, rfq.id));
    const [order] = await tx.insert(orders).values({ number, rfqId: rfq.id, userId: session.user.id, status: "awaiting_payment", currency: rfq.currency, totalMinor: rfq.totalMinor }).returning();
    await tx.insert(payments).values({ orderId: order.id, amountMinor: rfq.totalMinor, currency: rfq.currency, status: "awaiting_transfer" });
    const items = await tx.select().from(rfqItems).where(eq(rfqItems.rfqId, rfq.id));
    for (const item of items) {
      if (item.productId) {
        await tx.update(products).set({ stockReserved: sql`${products.stockReserved} + ${Math.ceil(Number(item.quantity))}` })
          .where(and(eq(products.id, item.productId), sql`${products.stockOnHand} - ${products.stockReserved} >= ${Math.ceil(Number(item.quantity))}`));
      }
    }
  });
  await audit("rfq.accepted", "rfq", rfq.number, { order: number }, session.user.id);
  redirect(`/${locale}/account?ok=accepted`);
}

export async function uploadProofAction(formData: FormData) {
  const locale = String(formData.get("locale") ?? "en");
  const orderId = Number(formData.get("orderId"));
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const [order] = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, session.user.id))).limit(1);
  if (!order) redirect(`/${locale}/account?err=notfound`);
  const [payment] = await db.select().from(payments).where(eq(payments.orderId, order.id)).limit(1);
  if (!payment) redirect(`/${locale}/account?err=nopayment`);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect(`/${locale}/account/orders/${orderId}?err=empty`);
  const allowed = new Map([["image/jpeg", ".jpg"], ["image/png", ".png"], ["application/pdf", ".pdf"]]);
  const ext = allowed.get(file.type);
  if (!ext || file.size > 10 * 1024 * 1024) redirect(`/${locale}/account/orders/${orderId}?err=file`);
  const storedName = `${payment.id}-${crypto.randomBytes(16).toString("hex")}${ext}`;
  const dir = path.join(process.cwd(), "uploads", "private");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, storedName), Buffer.from(await file.arrayBuffer()));
  await db.insert(paymentDocuments).values({ paymentId: payment.id, originalName: file.name.slice(0, 200), storedName, mime: file.type, sizeBytes: file.size, uploadedBy: session.user.id });
  if (payment.status === "awaiting_transfer" || payment.status === "rejected") {
    await db.update(payments).set({ status: "proof_submitted" }).where(eq(payments.id, payment.id));
  }
  await audit("payment.proof_submitted", "payment", payment.id, { file: storedName, size: file.size }, session.user.id);
  redirect(`/${locale}/account/orders/${orderId}?ok=proof`);
}
