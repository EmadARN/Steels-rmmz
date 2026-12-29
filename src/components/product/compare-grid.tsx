"use client";

import { Children, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ProductImage } from "./product-image";
import { ArrowRight, Check, GitCompareArrows, ImageIcon, X } from "lucide-react";
import { buyer } from "@/i18n/buyer";
import type { Locale } from "@/i18n";
import type { CardProduct } from "./product-card";

type Entry = Pick<CardProduct, "slug" | "name" | "sku" | "imageUrl" | "specs"> & {
  price: string;
  unit: string;
};

function Preview({ item }: { item: Entry }) {
  return (
    <span className="compare-preview">
      {item.imageUrl ? (
        <ProductImage src={item.imageUrl} alt="" fill sizes="96px" />
      ) : (
        <ImageIcon size={20} aria-hidden />
      )}
    </span>
  );
}

export function CompareGrid({
  locale,
  items,
  children,
  close,
  unitLabel,
}: {
  locale: Locale;
  items: Entry[];
  children: ReactNode;
  close: string;
  unitLabel: string;
}) {
  const copy = buyer[locale];
  const [selected, setSelected] = useState<Entry[]>([]);
  const [differences, setDifferences] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const rows = new Map(selected.flatMap((item) => item.specs?.map((s) => [s.key, s.label] as const) ?? []));
  const ready = selected.length === 2;
  const details = [
    { label: copy.price, values: selected.map((item) => item.price) },
    { label: unitLabel, values: selected.map((item) => item.unit) },
    ...Array.from(rows, ([key, label]) => ({
      label,
      values: selected.map((item) => item.specs?.find((spec) => spec.key === key)?.value ?? "—"),
    })),
  ].filter((row) => !differences || row.values[0] !== row.values[1]);
  const remove = (item: Entry) => setSelected(selected.filter((p) => p.slug !== item.slug));

  return (
    <>
      <div className="store-product-grid mt-2">
        {Children.map(children, (child, i) => {
          const item = items[i];
          const chosen = selected.some((p) => p.slug === item.slug);
          return (
            <div className="compare-cell" data-selected={chosen}>
              {child}
              {items.length > 1 && (
                <button
                  className="compare-select"
                  type="button"
                  aria-label={`${copy.compare} — ${item.name}`}
                  aria-pressed={chosen}
                  disabled={ready && !chosen}
                  onClick={() => (chosen ? remove(item) : setSelected([...selected, item]))}
                >
                  {chosen ? <Check size={15} aria-hidden /> : <GitCompareArrows size={15} aria-hidden />}
                  {copy.compare}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {selected.length > 0 && (
        <div className="compare-bar">
          <div className="compare-picks" role="status">
            {selected.map((item) => (
              <button
                key={item.slug}
                type="button"
                aria-label={`${copy.remove} — ${item.name}`}
                title={item.name}
                onClick={() => remove(item)}
              >
                <Preview item={item} />
                <bdi dir="ltr">{item.sku}</bdi>
                <X size={14} aria-hidden />
              </button>
            ))}
            {!ready && <span>{copy.second}</span>}
          </div>
          {ready && (
            <button className="store-button" type="button" onClick={() => dialog.current?.showModal()}>
              <GitCompareArrows size={17} aria-hidden />
              {copy.compare}
            </button>
          )}
          <button
            type="button"
            className="store-icon"
            aria-label={copy.clear}
            title={copy.clear}
            onClick={() => setSelected([])}
          >
            <X size={17} />
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className="compare-dialog"
        aria-labelledby="compare-title"
        data-lenis-prevent
        onClose={() => setDifferences(false)}
      >
        <div className="compare-heading">
          <h2 id="compare-title">
            <GitCompareArrows size={22} aria-hidden />
            {copy.title}
          </h2>
          <button
            type="button"
            className="store-icon"
            aria-label={close}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        {ready && (
          <div className="compare-body">
            <label className="compare-toggle">
              <input
                type="checkbox"
                checked={differences}
                onChange={(event) => setDifferences(event.target.checked)}
              />
              {copy.differences}
            </label>
            <table aria-labelledby="compare-title">
              <thead>
                <tr>
                  <td />
                  {selected.map((item) => (
                    <th key={item.slug} scope="col">
                      <Preview item={item} />
                      <bdi dir="ltr" className="compare-sku">
                        {item.sku}
                      </bdi>
                      <bdi>{item.name}</bdi>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {details.map(({ label, values }, index) => (
                  <tr key={index}>
                    <th scope="row">{label}</th>
                    {values.map((value, i) => (
                      <td key={selected[i].slug}>
                        <bdi>{value}</bdi>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td />
                  {selected.map((item) => (
                    <td key={item.slug}>
                      <Link
                        onNavigate={() => dialog.current?.close()}
                        href={`/${locale}/product/${item.slug}`}
                        prefetch={false}
                        aria-label={`${copy.action} — ${item.name}`}
                      >
                        {copy.action}
                        <ArrowRight size={16} className="rtl:rotate-180" aria-hidden />
                      </Link>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
            {!details.length && (
              <p role="status" className="text-center py-4">
                {copy.same}
              </p>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
