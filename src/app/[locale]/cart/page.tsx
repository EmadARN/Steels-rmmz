import Link from "next/link";
import Image from "next/image";
import { inArray } from "drizzle-orm";
import { getDict, INTL_LOCALE, type Locale } from "@/i18n";
import { readCart } from "@/lib/cart";
import { db } from "@/db";
import { products, productTranslations } from "@/db/schema";
import { formatMinor, lineTotal, sumMinor } from "@/lib/money";
import { updateCartQtyAction, removeFromCartAction } from "@/lib/actions/cart";
import { RfqForm } from "@/components/cart/rfq-form";
import { getSession } from "@/lib/guard";

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  const t = getDict(locale);
  const p = `/${locale}`;
  const cart = await readCart();
  const session = await getSession();
  const ids = cart.map((c) => c.productId);
  const rows = ids.length ? await db.select().from(products).where(inArray(products.id, ids)) : [];
  const trs = ids.length ? await db.select().from(productTranslations).where(inArray(productTranslations.productId, ids)) : [];
  const nameOf = (id: number) => trs.find((r) => r.productId === id && r.locale === locale)?.name ?? trs.find((r) => r.productId === id && r.locale === "en")?.name ?? `#${id}`;
  const lines = rows.map((prod) => {
    const qty = cart.find((c) => c.productId === prod.id)!.qty;
    const price = prod.priceMode === "indicative" ? prod.indicativePriceMinor : null;
    return { prod, qty, price, line: price != null ? lineTotal(qty, price) : null };
  });
  const knownTotal = sumMinor(lines.map((l) => l.line));
  const intl = INTL_LOCALE[locale];
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold text-text">{t.cart.title}</h1>
      {lines.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border p-14 text-center">
          <p className="font-bold text-text">{t.cart.empty}</p>
          <Link href={`${p}/catalog`} className="mt-4 inline-block cursor-pointer rounded-md bg-brand px-6 py-3 font-bold text-brand-fg">{t.cart.browse}</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]">
          <section aria-label={t.cart.title} className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {lines.map(({ prod, qty, price, line }) => (
              <div key={prod.id} className="flex flex-wrap items-center gap-4 p-4">
                <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg bg-bg">
                  <Image src={`/images/products/${prod.family === "coil" ? "sheet" : prod.family === "profile" ? "bar" : prod.family}.jpg`} alt={nameOf(prod.id)} fill sizes="112px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`${p}/product/${prod.slug}`} className="cursor-pointer font-bold leading-snug text-text hover:text-brand">{nameOf(prod.id)}</Link>
                  <p className="tnum mt-0.5 text-[11px] uppercase text-muted">{prod.sku} · {prod.unit}</p>
                  <p className="tnum mt-1 text-xs text-brand">{price != null ? formatMinor(price, prod.currency, intl) : t.prod.quote_only}</p>
                </div>
                <form action={updateCartQtyAction} className="flex items-center gap-2">
                  <input type="hidden" name="productId" value={prod.id} />
                  <label className="sr-only" htmlFor={`q-${prod.id}`}>{t.cart.qty}</label>
                  <input id={`q-${prod.id}`} name="qty" type="number" min="0" step="any" defaultValue={qty} className="tnum h-10 w-20 rounded-md border border-border bg-bg px-2 text-sm" />
                  <button type="submit" className="cursor-pointer rounded-md border border-border px-3 py-2 text-xs font-semibold text-text hover:border-brand">{t.admin.save}</button>
                </form>
                <form action={removeFromCartAction}>
                  <input type="hidden" name="productId" value={prod.id} />
                  <button type="submit" className="cursor-pointer rounded-md border border-error/40 px-3 py-2 text-xs font-semibold text-error hover:bg-error/10">{t.cart.remove}</button>
                </form>
                <p className="tnum w-full text-end text-sm font-bold text-text sm:w-auto">{line != null ? formatMinor(line, prod.currency, intl) : "—"}</p>
              </div>
            ))}
            <div className="flex items-center justify-between p-4">
              <span className="font-bold text-text">{t.cart.total}</span>
              <span className="tnum font-extrabold text-brand">{formatMinor(knownTotal, "IRR", intl)}</span>
            </div>
            <p className="px-4 pb-4 text-[11px] text-muted">{t.cart.indicative_note}</p>
          </section>
          <RfqForm locale={locale} t={t} defaults={{ name: session?.user.name, email: session?.user.email }} />
        </div>
      )}
    </div>
  );
}
