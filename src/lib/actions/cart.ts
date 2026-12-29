"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { combinedQuantity, validQuantity } from "@/lib/quantity";
import { readCart, writeCart } from "@/lib/cart";
import { storefrontProducts } from "@/lib/storefront-publication";

export type AddToCartState = { result?: "added" | "unavailable" | "invalid" | "full" };

export async function addToCartAction(
  _previous: AddToCartState,
  formData: FormData,
): Promise<AddToCartState> {
  const productId = Number(formData.get("productId"));
  const qty = Number(formData.get("qty"));
  if (!Number.isInteger(productId) || productId <= 0 || productId > 2_147_483_647 || !validQuantity(qty))
    return { result: "invalid" };
  const [available] = await db
    .select({ unit: products.unit })
    .from(products)
    .where(and(eq(products.id, productId), storefrontProducts));
  if (!available) return { result: "unavailable" };
  const items = await readCart();
  const i = items.findIndex((x) => x.productId === productId);
  const total = combinedQuantity(items[i]?.qty ?? 0, qty, available.unit);
  if (total === null) return { result: "invalid" };
  if (i >= 0) items[i] = { productId, qty: total };
  else if (items.length < 50) items.push({ productId, qty });
  else return { result: "full" };
  await writeCart(items);
  revalidatePath("/", "layout");
  return { result: "added" };
}

export async function updateCartQtyAction(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const qty = Number(formData.get("qty"));
  if (!Number.isInteger(productId) || productId <= 0) return;
  const items = await readCart();
  if (!items.some((i) => i.productId === productId) || !validQuantity(qty)) return;
  const [product] = await db
    .select({ unit: products.unit })
    .from(products)
    .where(and(eq(products.id, productId), storefrontProducts));
  if (!product || !validQuantity(qty, product.unit)) return;
  const next = items.map((i) => (i.productId === productId ? { productId, qty } : i));
  await writeCart(next);
  revalidatePath("/", "layout");
}

export async function removeFromCartAction(formData: FormData) {
  const productId = Number(formData.get("productId"));
  if (!Number.isInteger(productId)) return;
  const items = await readCart();
  await writeCart(items.filter((x) => x.productId !== productId));
  revalidatePath("/", "layout");
}
