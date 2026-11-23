// Legal state transitions (brief §10.3). Single source of truth for services, UI and tests.
import type { RfqStatus, OrderStatus, PaymentStatus } from "@/db/schema";

export const RFQ_TRANSITIONS: Record<RfqStatus, RfqStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["under_review", "cancelled"],
  under_review: ["issued", "rejected", "cancelled"],
  issued: ["accepted", "rejected", "expired", "cancelled"],
  accepted: ["cancelled"],
  rejected: [],
  expired: [],
  cancelled: [],
};

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["awaiting_review", "cancelled"],
  awaiting_review: ["awaiting_payment", "cancelled"],
  awaiting_payment: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["ready_for_shipment", "cancelled"],
  ready_for_shipment: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  not_requested: ["awaiting_transfer"],
  awaiting_transfer: ["proof_submitted"],
  proof_submitted: ["under_verification", "rejected"],
  under_verification: ["verified", "partially_paid", "rejected"],
  partially_paid: ["under_verification", "verified", "rejected"],
  verified: ["refunded"],
  rejected: ["awaiting_transfer"],
  refunded: [],
};

// Invariants: a payment can only become "verified" via the finance role.
// Proof upload may move -> proof_submitted/under_verification only. Never "verified".
export function canTransition<S extends string>(
  table: Record<S, S[]>,
  from: S,
  to: S,
): boolean {
  return (table[from] ?? []).includes(to);
}
