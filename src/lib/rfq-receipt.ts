import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function signature(number: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required for quotation confirmations.");
  return createHmac("sha256", secret).update(`rfq-receipt:${number}`).digest("base64url");
}

export function rfqReceiptPath(locale: string, number: string) {
  const query = new URLSearchParams({ n: number, receipt: signature(number) });
  return `/${locale}/rfq/success?${query}`;
}

export function validRfqReceipt(number: unknown, receipt: unknown): number is string {
  if (typeof number !== "string" || !/^RFQ-\d{4}-\d{5,16}$/.test(number)) return false;
  if (typeof receipt !== "string" || !/^[\w-]{43}$/.test(receipt)) return false;
  return timingSafeEqual(Buffer.from(receipt), Buffer.from(signature(number)));
}
