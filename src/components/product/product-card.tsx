import Link from "next/link";
import Image from "next/image";
import { getDict, INTL_LOCALE, type Locale } from "@/i18n";
import { formatMinor } from "@/lib/money";

export type CardProduct = {
  slug: string; sku: string; name: string; imageUrl: string | null;
  priceMode: string; priceMinor: number | null; currency: string; demo: boolean; stock: number; unit: string;
};

export function ProductCard({ p, locale }: { p: CardProduct; locale: Locale }) {
  const t = getDict(locale);
  const price = p.priceMode === "indicative" && p.priceMinor != null
    ? `${t.prod.from} ${formatMinor(p.priceMinor, p.currency, INTL_LOCALE[locale])}`
    : t.prod.quote_only;
  return (
    <Link href={`/${locale}/product/${p.slug}`} className="group cursor-pointer rounded-xl border border-border bg-surface p-3 transition-colors hover:border-brand focus-visible:border-brand">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-bg">
        {p.imageUrl && (
          <Image src={p.imageUrl} alt={p.name} fill sizes="(max-width:768px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 motion-reduce:transition-none group-hover:scale-[1.03]" />
        )}
        {p.demo && <span className="absolute top-2 start-2 rounded bg-warning/90 px-2 py-0.5 text-[10px] font-bold text-white">{t.prod.demo}</span>}
      </div>
      <div className="pt-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-text">{p.name}</h3>
        <p className="tnum mt-1 text-[11px] uppercase tracking-wide text-muted">{p.sku}</p>
        <p className="mt-2 text-[13px] font-bold text-brand">{price}</p>
      </div>
    </Link>
  );
}
