import "server-only";
import { randomUUID } from "node:crypto";
import { validQuantity } from "./quantity";
import { cookies } from "next/headers";

export type CartItem = { productId: number; qty: number };
const KEY = "ib2b_cart";
type CartState = { items: CartItem[]; requestKey?: string };

export async function readCart(): Promise<CartItem[]> {
  return (await readCartState()).items;
}

export async function readCartState(): Promise<CartState> {
  const jar = await cookies();
  try {
    const raw = jar.get(KEY)?.value;
    if (!raw) return { items: [] };
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString()) as unknown;
    const state: CartState | null = Array.isArray(parsed) ? { items: parsed } : (parsed as CartState | null);
    if (!Array.isArray(state?.items)) return { items: [] };
    const items = state.items;
    if (
      items.length > 50 ||
      new Set(items.map((i) => i.productId)).size !== items.length ||
      items.some(
        (i) =>
          !Number.isInteger(i.productId) ||
          i.productId < 1 ||
          i.productId > 2147483647 ||
          !validQuantity(i.qty),
      )
    )
      return { items: [] };
    return { items, requestKey: typeof state.requestKey === "string" ? state.requestKey : undefined };
  } catch {
    return { items: [] };
  }
}

export async function writeCart(items: CartItem[]) {
  const jar = await cookies();
  const raw = Buffer.from(JSON.stringify({ items: items.slice(0, 50), requestKey: randomUUID() })).toString(
    "base64url",
  );
  jar.set(KEY, raw, {
    httpOnly: true,
    sameSite: "lax",
    secure: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https"),
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}
