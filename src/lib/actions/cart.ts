"use server";
import { revalidatePath } from "next/cache";
import { readCart, writeCart } from "@/lib/cart";

export async function addToCartAction(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const qty = Number(formData.get("qty") ?? 1);
  if (!Number.isInteger(productId) || productId <= 0) return;
  if (!Number.isFinite(qty) || qty <= 0) return;
  const items = await readCart();
  const i = items.findIndex((x) => x.productId === productId);
  if (i >= 0) items[i] = { productId, qty: Math.min(items[i].qty + qty, 1_000_000) };
  else items.push({ productId, qty: Math.min(qty, 1_000_000) });
  await writeCart(items);
  revalidatePath("/", "layout");
}

export async function updateCartQtyAction(formData: FormData) {
  const productId = Number(formData.get("productId"));
  const qty = Number(formData.get("qty"));
  if (!Number.isInteger(productId) || productId <= 0) return;
  const items = await readCart();
  const next = !Number.isFinite(qty) || qty <= 0 ? items.filter((x) => x.productId !== productId) : items.map((x) => (x.productId === productId ? { ...x, qty: Math.min(qty, 1_000_000) } : x));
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
