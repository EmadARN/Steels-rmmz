import { eq, and } from "drizzle-orm";
import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { paymentDocuments } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { audit } from "@/lib/audit";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ locale: string; id: string; docId: string }> },
) {
  const { locale, id, docId } = await params;
  const gate = await requirePermission("payments.verify");
  if (!gate.ok)
    return new NextResponse("Forbidden", { status: gate.reason === "unauthenticated" ? 401 : 403 });
  const paymentId = Number(id);
  if (![paymentId, Number(docId)].every((n) => Number.isInteger(n) && n > 0 && n <= 2147483647))
    return new NextResponse(null, { status: 404 });
  const [doc] = await db
    .select()
    .from(paymentDocuments)
    .where(and(eq(paymentDocuments.id, Number(docId)), eq(paymentDocuments.paymentId, paymentId)))
    .limit(1);
  if (!doc) return new NextResponse("Not found", { status: 404 });
  const filePath = path.join(process.cwd(), "uploads", "private", doc.storedName);
  if (path.dirname(filePath) !== path.join(process.cwd(), "uploads", "private"))
    return new NextResponse("Bad request", { status: 400 });
  try {
    const data = await readFile(filePath);
    await audit(
      "payment.doc_download",
      "payment_document",
      doc.id,
      { paymentId, locale },
      gate.session.user.id,
    );
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": doc.mime,
        "Content-Disposition": `inline; filename="proof-${doc.id}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
