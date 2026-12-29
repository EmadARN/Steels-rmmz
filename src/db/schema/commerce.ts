import { pgTable, text, timestamp, integer, numeric, bigint, index } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { products } from "./catalog";

export const RFQ_STATUSES = [
  "draft",
  "submitted",
  "under_review",
  "issued",
  "accepted",
  "rejected",
  "expired",
  "cancelled",
] as const;
export type RfqStatus = (typeof RFQ_STATUSES)[number];

export const ORDER_STATUSES = [
  "draft",
  "submitted",
  "awaiting_review",
  "awaiting_payment",
  "confirmed",
  "processing",
  "ready_for_shipment",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "not_requested",
  "awaiting_transfer",
  "proof_submitted",
  "under_verification",
  "partially_paid",
  "verified",
  "rejected",
  "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const rfqs = pgTable(
  "rfqs",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    number: text("number").notNull().unique(),
    submissionKey: text("submission_key").unique(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    guestPhone: text("guest_phone"),
    companyName: text("company_name"),
    note: text("note"),
    status: text("status").notNull().default("submitted").$type<RfqStatus>(),
    currency: text("currency").notNull().default("IRR"),
    totalMinor: bigint("total_minor", { mode: "number" }).notNull().default(0),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    sellerNotes: text("seller_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rfqs_user_idx").on(t.userId), index("rfqs_status_idx").on(t.status)],
);

export const rfqItems = pgTable("rfq_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  rfqId: integer("rfq_id")
    .notNull()
    .references(() => rfqs.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  nameSnapshot: text("name_snapshot").notNull(),
  skuSnapshot: text("sku_snapshot").notNull(),
  quantity: numeric("quantity", { precision: 14, scale: 3 }).notNull(),
  unit: text("unit").notNull(),
  unitPriceMinor: bigint("unit_price_minor", { mode: "number" }),
  lineTotalMinor: bigint("line_total_minor", { mode: "number" }),
});

export const orders = pgTable(
  "orders",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    number: text("number").notNull().unique(),
    rfqId: integer("rfq_id").references(() => rfqs.id, { onDelete: "set null" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    status: text("status").notNull().default("awaiting_review").$type<OrderStatus>(),
    currency: text("currency").notNull().default("IRR"),
    totalMinor: bigint("total_minor", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("orders_user_idx").on(t.userId), index("orders_status_idx").on(t.status)],
);

export const payments = pgTable(
  "payments",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
    currency: text("currency").notNull().default("IRR"),
    status: text("status").notNull().default("awaiting_transfer").$type<PaymentStatus>(),
    reference: text("reference"),
    financeNote: text("finance_note"),
    verifiedBy: text("verified_by").references(() => user.id, { onDelete: "set null" }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_order_idx").on(t.orderId), index("payments_status_idx").on(t.status)],
);

export const paymentDocuments = pgTable("payment_documents", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  paymentId: integer("payment_id")
    .notNull()
    .references(() => payments.id, { onDelete: "cascade" }),
  originalName: text("original_name").notNull(),
  storedName: text("stored_name").notNull().unique(),
  mime: text("mime").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditEvents = pgTable(
  "audit_events",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    actorId: text("actor_id"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    meta: text("meta"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_entity_idx").on(t.entity, t.entityId)],
);
