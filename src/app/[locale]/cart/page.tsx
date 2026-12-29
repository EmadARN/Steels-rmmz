import { customCopy } from "@/i18n/custom";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { ImageIcon, ShoppingCart } from "lucide-react";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getDict, type Locale } from "@/i18n";
import { readCartState } from "@/lib/cart";
import { CATALOG_FACETS, primaryImages } from "@/lib/catalog";
import { db } from "@/db";
import { attributes, productAttributeValues, products, productTranslations } from "@/db/schema";
import { updateCartQtyAction, removeFromCartAction } from "@/lib/actions/cart";
import { RfqForm } from "@/components/cart/rfq-form";
import { SubmitButton } from "@/components/cart/submit-button";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ProductImage } from "@/components/product/product-image";
import { getSession } from "@/lib/guard";
import { storefrontProducts } from "@/lib/storefront-publication";
import { quantityStep, validQuantity } from "@/lib/quantity";
import { localizedName, unitLabel } from "@/i18n/content";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">) {
  return { title: getDict((await params).locale as Locale).cart.title, robots: { index: false } };
}

export default async function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  const t = getDict(locale);
  const prefix = `/${locale}`;
  const [{ items: cart, requestKey }, session] = await Promise.all([readCartState(), getSession()]);
  const ids = cart.map((entry) => entry.productId);
  const [rows, translations, images, specifications] = ids.length
    ? await Promise.all([
        db
          .select({
            id: products.id,
            slug: products.slug,
            sku: products.sku,
            unit: products.unit,
            currency: products.currency,
          })
          .from(products)
          .where(and(inArray(products.id, ids), storefrontProducts)),
        db.select().from(productTranslations).where(inArray(productTranslations.productId, ids)),
        primaryImages(ids),
        db
          .select({
            productId: productAttributeValues.productId,
            key: attributes.key,
            unit: attributes.unit,
            nameEn: attributes.nameEn,
            nameFa: attributes.nameFa,
            nameZh: attributes.nameZh,
            value: sql<
              string | null
            >`coalesce(${productAttributeValues.valueText}, trim_scale(${productAttributeValues.valueNumber})::text)`,
          })
          .from(productAttributeValues)
          .innerJoin(attributes, eq(attributes.id, productAttributeValues.attributeId))
          .where(
            and(inArray(productAttributeValues.productId, ids), inArray(attributes.key, [...CATALOG_FACETS])),
          )
          .orderBy(asc(attributes.id)),
      ])
    : ([[], [], new Map<number, string>(), []] as const);

  const productsById = new Map(rows.map((product) => [product.id, product]));
  const names = new Map(
    translations.filter((row) => row.locale === locale).map((row) => [row.productId, row.name]),
  );
  const englishNames = new Map(
    translations.filter((row) => row.locale === "en").map((row) => [row.productId, row.name]),
  );

  const lines = cart.map(({ productId, qty }) => {
    const product = productsById.get(productId);
    const available = !!product && validQuantity(qty, product.unit) && product.currency === "IRR";
    const name = available
      ? (names.get(productId) ?? englishNames.get(productId) ?? product.sku)
      : t.storefront.unavailable;
    const specs = available
      ? specifications.filter((spec) => spec.productId === productId && spec.value)
      : [];
    return {
      productId,
      qty,
      product,
      name,
      available,
      specs,
      image: available ? images.get(productId) : undefined,
    };
  });
  const canQuote = lines.every(({ available }) => available);

  return (
    <div className="store-container store-page">
      <Breadcrumbs
        label={t.storefront.breadcrumb}
        items={[{ label: t.nav.home, href: prefix }, { label: t.cart.title }]}
      />
      <div className="store-page-heading flex flex-wrap items-end justify-between gap-3">
        <h1 className="store-heading">{t.cart.title}</h1>
        <Link href={`${prefix}/custom-order`} className="store-link text-sm">
          {customCopy[locale].title}
        </Link>
        {cart.length > 0 && (
          <Link href={`${prefix}/catalog`} className="store-link text-sm">
            {t.storefront.continueBrowsing}
          </Link>
        )}
      </div>
      {cart.length === 0 ? (
        <div className="store-panel store-empty mx-auto mt-7 max-w-2xl">
          <ShoppingCart size={30} className="mx-auto mb-4 text-brand" aria-hidden="true" />
          <h2 className="store-subheading">{t.cart.empty}</h2>
          <Link href={`${prefix}/catalog`} className="store-button mt-5">
            {t.cart.browse}
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section aria-label={t.cart.title} className="store-panel">
            <h2 className="border-b border-border px-4 py-4 text-base font-bold sm:px-5">
              {t.storefront.requestDetails}
            </h2>
            <ul className="divide-y divide-border">
              {lines.map(({ productId, qty, product, name, available, image, specs }) => (
                <li key={productId} className="p-4 sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className="relative grid h-16 w-20 shrink-0 place-items-center overflow-hidden rounded-sm bg-brand-subtle text-brand">
                      {image ? (
                        <ProductImage src={image} alt="" fill sizes="80px" className="object-cover" />
                      ) : (
                        <ImageIcon size={22} aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      {available && product ? (
                        <>
                          <Link
                            href={`${prefix}/product/${product.slug}`}
                            className="store-link font-bold break-words"
                          >
                            <bdi>{name}</bdi>
                          </Link>
                          <p className="store-meta tnum mt-1 break-words">
                            <bdi dir="ltr">{product.sku}</bdi> · <bdi>{unitLabel(product.unit, locale)}</bdi>
                          </p>
                          <p className="mt-1 text-sm font-semibold text-brand">{t.prod.quote_only}</p>
                        </>
                      ) : (
                        <p className="font-bold text-error">{name}</p>
                      )}
                    </div>
                  </div>
                  {specs.length > 0 && (
                    <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-b border-border pb-3 text-xs text-muted">
                      {specs.map((spec) => (
                        <div key={spec.key} className="flex flex-wrap items-baseline gap-x-1.5">
                          <dt>{localizedName(locale, spec)}</dt>
                          <dd className="tnum font-semibold text-text">
                            <bdi>
                              {spec.value}
                              {spec.unit ? ` ${spec.unit}` : ""}
                            </bdi>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className="mt-4 flex flex-wrap items-end gap-2">
                    {available && (
                      <form action={updateCartQtyAction} className="flex items-end gap-2">
                        <input type="hidden" name="productId" value={productId} />
                        <div>
                          <label className="store-label" htmlFor={`q-${productId}`}>
                            {t.prod.qty}
                          </label>
                          <input
                            key={qty}
                            id={`q-${productId}`}
                            name="qty"
                            type="number"
                            min={quantityStep(product!.unit)}
                            max="1000000"
                            step={quantityStep(product!.unit)}
                            required
                            inputMode="decimal"
                            dir="ltr"
                            defaultValue={qty}
                            className="store-field store-quantity tnum"
                          />
                        </div>
                        <SubmitButton label={t.admin.save} className="store-button--secondary px-3" />
                      </form>
                    )}
                    <form action={removeFromCartAction}>
                      <input type="hidden" name="productId" value={productId} />
                      <SubmitButton label={t.cart.remove} className="store-button--danger px-3" />
                    </form>
                  </div>
                </li>
              ))}
            </ul>
            {canQuote && (
              <p className="store-meta border-t border-border bg-bg p-4 sm:p-5">{t.cart.quote_note}</p>
            )}
          </section>
          {canQuote ? (
            <RfqForm
              locale={locale}
              requestKey={requestKey ?? randomUUID()}
              t={t.cart}
              defaults={{ name: session?.user.name, email: session?.user.email }}
            />
          ) : (
            <div className="store-panel p-5">
              <p className="store-status store-status--error">{t.cart.changed}</p>
              <Link href={`${prefix}/catalog`} className="store-button mt-4">
                {t.cart.browse}
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
