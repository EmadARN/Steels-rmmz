"use server";
import { customSku } from "@/lib/custom-order";
import { localeOf } from "./shared";
import { lineTotal, sumMinor } from "@/lib/money";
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
  const locale = localeOf(formData);
  const rfqId = Number(formData.get("rfqId"));
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const [rfq] = await db
    .select()
    .from(rfqs)
    .where(and(eq(rfqs.id, rfqId), eq(rfqs.userId, session.user.id)))
    .limit(1);
  if (!rfq) redirect(`/${locale}/account?err=notfound`);
  if (!canTransition(RFQ_TRANSITIONS, rfq.status, "accepted")) redirect(`/${locale}/account?err=state`);
  if (rfq.validUntil && rfq.validUntil.getTime() < Date.now()) redirect(`/${locale}/account?err=expired`);
  const number = await db
    .transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(5281, 2)`);
      const [current] = await tx
        .select()
        .from(rfqs)
        .where(and(eq(rfqs.id, rfqId), eq(rfqs.userId, session.user.id)))
        .for("update");
      if (
        !current ||
        current.status !== "issued" ||
        !current.validUntil ||
        current.validUntil.getTime() <= Date.now()
      )
        return null;
      const items = await tx.select().from(rfqItems).where(eq(rfqItems.rfqId, rfqId));
      if (
        !items.length ||
        items.some(
          (i) =>
            (!i.productId && i.skuSnapshot !== customSku) ||
            !i.unitPriceMinor ||
            !i.lineTotalMinor ||
            lineTotal(Number(i.quantity), i.unitPriceMinor) !== i.lineTotalMinor,
        ) ||
        sumMinor(items.map((i) => i.lineTotalMinor)) !== current.totalMinor
      )
        return null;
      for (const item of items) {
        if (!item.productId && item.skuSnapshot === customSku) continue;
        const needed = Math.ceil(Number(item.quantity));
        const [reserved] = await tx
          .update(products)
          .set({ stockReserved: sql`${products.stockReserved} + ${needed}` })
          .where(
            and(
              eq(products.id, item.productId!),
              eq(products.unit, item.unit),
              sql`${products.stockOnHand} - ${products.stockReserved} >= ${needed}`,
            ),
          )
          .returning({ id: products.id });
        if (!reserved) throw new Error("Reservation unavailable");
      }
      const [{ next }] = await tx
        .select({
          next: sql<string>`coalesce(max(split_part(${orders.number}, '-', 3)::bigint), 0) + 1`,
        })
        .from(orders)
        .where(sql`${orders.number} ~ '^ORD-[0-9]{4}-[0-9]+$'`);
      const number = `ORD-${new Date().getFullYear()}-${String(next).padStart(5, "0")}`;
      await tx.update(rfqs).set({ status: "accepted", updatedAt: new Date() }).where(eq(rfqs.id, rfqId));
      const [order] = await tx
        .insert(orders)
        .values({
          number,
          rfqId,
          userId: session.user.id,
          status: "awaiting_payment",
          currency: current.currency,
          totalMinor: current.totalMinor,
        })
        .returning();
      await tx.insert(payments).values({
        orderId: order.id,
        amountMinor: current.totalMinor,
        currency: current.currency,
        status: "awaiting_transfer",
      });
      return number;
    })
    .catch(() => null);
  if (!number) redirect(`/${locale}/account?err=state`);
  await audit("rfq.accepted", "rfq", rfq.number, { order: number }, session.user.id);
  redirect(`/${locale}/account?ok=accepted`);
}

export async function uploadProofAction(formData: FormData) {
  const locale = localeOf(formData);
  const orderId = Number(formData.get("orderId"));
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, session.user.id)))
    .limit(1);
  if (!order) redirect(`/${locale}/account?err=notfound`);
  const [payment] = await db.select().from(payments).where(eq(payments.orderId, order.id)).limit(1);
  if (!payment) redirect(`/${locale}/account?err=nopayment`);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect(`/${locale}/account/orders/${orderId}?err=empty`);
  const allowed = new Map([
    ["image/jpeg", ".jpg"],
    ["image/png", ".png"],
    ["application/pdf", ".pdf"],
  ]);
  const ext = allowed.get(file.type);
  if (!ext || file.size > 10 * 1024 * 1024) redirect(`/${locale}/account/orders/${orderId}?err=file`);
  const bytes = Buffer.from(await file.arrayBuffer());
  const signature = ext === ".jpg" ? "ffd8ff" : ext === ".png" ? "89504e470d0a1a0a" : "255044462d";
  if (
    bytes.subarray(0, signature.length / 2).toString("hex") !== signature ||
    order.status !== "awaiting_payment" ||
    !["awaiting_transfer", "rejected", "proof_submitted", "under_verification", "partially_paid"].includes(
      payment.status,
    )
  )
    redirect(`/${locale}/account/orders/${orderId}?err=file`);
  const storedName = `${payment.id}-${crypto.randomBytes(16).toString("hex")}${ext}`;
  const dir = path.join(process.cwd(), "uploads", "private");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, storedName), bytes, { flag: "wx" });
  await db.insert(paymentDocuments).values({
    paymentId: payment.id,
    originalName: file.name.slice(0, 200),
    storedName,
    mime: file.type,
    sizeBytes: file.size,
    uploadedBy: session.user.id,
  });
  if (payment.status === "awaiting_transfer" || payment.status === "rejected") {
    await db
      .update(payments)
      .set({ status: "proof_submitted" })
      .where(and(eq(payments.id, payment.id), eq(payments.status, payment.status)));
  }
  await audit(
    "payment.proof_submitted",
    "payment",
    payment.id,
    { file: storedName, size: file.size },
    session.user.id,
  );
  redirect(`/${locale}/account/orders/${orderId}?ok=proof`);
}
