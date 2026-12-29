import { buyer } from "@/i18n/buyer";
import Link from "next/link";
import { ArrowRight, ImageIcon } from "lucide-react";
import { ProductImage } from "./product-image";
import { getDict, type Locale } from "@/i18n";

export type CardProduct = {
  specs?: { key: string; label: string; value: string }[];
  slug: string;
  sku: string;
  name: string;
  imageUrl: string | null;
  stock: number;
  unit: string;
};

export function ProductCard({
  p,
  locale,
  priority = false,
  heading: Heading = "h3",
}: {
  p: CardProduct;
  locale: Locale;
  priority?: boolean;
  heading?: "h2" | "h3";
}) {
  const t = getDict(locale);
  const highlights = ["grade", "thickness_mm", "diameter_mm", "od_mm", "standard", "finish"]
    .flatMap((key) => p.specs?.filter((spec) => spec.key === key) ?? [])
    .slice(0, 2);
  return (
    <Link href={`/${locale}/product/${p.slug}`} prefetch={false} className="store-panel store-card group">
      <div className="store-card-media">
        {p.imageUrl ? (
          <ProductImage
            src={p.imageUrl}
            alt=""
            fill
            sizes="(max-width: 368px) 100vw, (max-width: 1023px) 50vw, (max-width: 1360px) 28vw, 312px"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
          />
        ) : (
          <ImageIcon size={30} aria-hidden="true" />
        )}
      </div>
      <div>
        <p className="store-card-sku tnum">
          <bdi dir="ltr">{p.sku}</bdi>
        </p>
        <Heading className="store-card-title">
          <bdi>{p.name}</bdi>
        </Heading>
      </div>
      <div className="card-specs">
        {highlights.map((spec) => (
          <span key={spec.key}>
            <span>{spec.label}</span> <bdi dir="ltr">{spec.value}</bdi>
          </span>
        ))}
      </div>
      <div className="store-card-price">
        <span>{t.prod.quote_only}</span>
        <span className="card-action">
          {buyer[locale].action}
          <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
