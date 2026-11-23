import "server-only";
import { cookies } from "next/headers";

export type CartItem = { productId: number; qty: number };
const KEY = "ib2b_cart";

export async function readCart(): Promise<CartItem[]> {
  const jar = await cookies();
  try {
    const raw = jar.get(KEY)?.value;
    if (!raw) return [];
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString()) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i): i is CartItem =>
        !!i && typeof i === "object" &&
        Number.isInteger((i as CartItem).productId) &&
        (i as CartItem).productId > 0 &&
        Number.isFinite((i as CartItem).qty) && (i as CartItem).qty > 0)
      .map((i) => ({ productId: i.productId, qty: Math.min(i.qty, 1_000_000) }));
  } catch {
    return [];
  }
}

export async function writeCart(items: CartItem[]) {
  const jar = await cookies();
  const raw = Buffer.from(JSON.stringify(items.slice(0, 50))).toString("base64url");
  jar.set(KEY, raw, { httpOnly: true, sameSite: "lax", secure: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https"), path: "/", maxAge: 60 * 60 * 24 * 14 });
}
