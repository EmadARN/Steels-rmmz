import { describe, it, expect } from "vitest";
import { canTransition, RFQ_TRANSITIONS, ORDER_TRANSITIONS, PAYMENT_TRANSITIONS } from "@/lib/states";

describe("RFQ state machine", () => {
  it("allows submitted -> under_review -> issued -> accepted", () => {
    expect(canTransition(RFQ_TRANSITIONS, "submitted", "under_review")).toBe(true);
    expect(canTransition(RFQ_TRANSITIONS, "under_review", "issued")).toBe(true);
    expect(canTransition(RFQ_TRANSITIONS, "issued", "accepted")).toBe(true);
  });
  it("never allows draft -> issued directly", () => {
    expect(canTransition(RFQ_TRANSITIONS, "draft", "issued")).toBe(false);
  });
  it("terminal states have no outgoing transitions", () => {
    for (const s of ["rejected", "expired", "cancelled"] as const) {
      expect(RFQ_TRANSITIONS[s]).toEqual([]);
    }
  });
  it("accepted cannot be re-issued", () => {
    expect(canTransition(RFQ_TRANSITIONS, "accepted", "issued")).toBe(false);
  });
});

describe("Order state machine", () => {
  it("follows the proforma lifecycle", () => {
    expect(canTransition(ORDER_TRANSITIONS, "awaiting_review", "awaiting_payment")).toBe(true);
    expect(canTransition(ORDER_TRANSITIONS, "awaiting_payment", "confirmed")).toBe(true);
    expect(canTransition(ORDER_TRANSITIONS, "confirmed", "processing")).toBe(true);
  });
  it("cannot skip from awaiting_review to processing", () => {
    expect(canTransition(ORDER_TRANSITIONS, "awaiting_review", "processing")).toBe(false);
  });
  it("delivered is terminal", () => {
    expect(ORDER_TRANSITIONS.delivered).toEqual([]);
  });
});

describe("Payment state machine", () => {
  it("proof upload may only reach under_verification or rejected — never verified", () => {
    expect(canTransition(PAYMENT_TRANSITIONS, "proof_submitted", "verified")).toBe(false);
    expect(canTransition(PAYMENT_TRANSITIONS, "proof_submitted", "under_verification")).toBe(true);
    expect(canTransition(PAYMENT_TRANSITIONS, "proof_submitted", "rejected")).toBe(true);
  });
  it("awaiting_transfer cannot jump to verified", () => {
    expect(canTransition(PAYMENT_TRANSITIONS, "awaiting_transfer", "verified")).toBe(false);
  });
  it("verified is only reachable from under_verification or partially_paid", () => {
    const sources = Object.entries(PAYMENT_TRANSITIONS)
      .filter(([, targets]) => targets.includes("verified"))
      .map(([from]) => from);
    expect(sources.sort()).toEqual(["partially_paid", "under_verification"]);
  });
  it("rejected payments may return to awaiting_transfer", () => {
    expect(canTransition(PAYMENT_TRANSITIONS, "rejected", "awaiting_transfer")).toBe(true);
  });
  it("every declared target is a known state", () => {
    for (const table of [RFQ_TRANSITIONS, ORDER_TRANSITIONS, PAYMENT_TRANSITIONS]) {
      for (const targets of Object.values(table)) {
        for (const t of targets) expect(Object.keys(table)).toContain(t);
      }
    }
  });
});
