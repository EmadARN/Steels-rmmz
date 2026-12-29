"use client";

import { useState } from "react";
import { ImageIcon, Maximize2 } from "lucide-react";
import { ProductImage } from "./product-image";

type Media = { id: number; url: string; alt: string };

export function ProductGallery({
  images,
  title,
  imageLabel,
  fullLabel,
  locale,
}: {
  images: Media[];
  title: string;
  imageLabel: string;
  fullLabel: string;
  locale: string;
}) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? images[0];
  const format = new Intl.NumberFormat(locale);

  return (
    <div className="min-w-0">
      <div className="store-panel relative grid aspect-[4/3] place-items-center overflow-hidden bg-[var(--media-bg)] text-muted">
        {current ? (
          <ProductImage
            quality={85}
            src={current.url}
            alt={locale === "en" && current.alt ? current.alt : title}
            fill
            loading="eager"
            fetchPriority={index === 0 ? "high" : undefined}
            sizes="(max-width: 1023px) 100vw, 50vw"
            className="object-cover"
          />
        ) : (
          <ImageIcon size={44} aria-hidden="true" />
        )}
        {current && (
          <a
            href={current.url}
            target="_blank"
            rel="noopener noreferrer"
            className="store-icon absolute end-3 bottom-3"
            aria-label={fullLabel}
          >
            <Maximize2 size={18} aria-hidden="true" />
          </a>
        )}
      </div>
      {images.length > 1 && (
        <ul aria-label={imageLabel} className="mt-3 flex flex-wrap gap-2">
          {images.map((media, position) => (
            <li key={media.id}>
              <button
                type="button"
                aria-pressed={index === position}
                aria-label={`${imageLabel} ${format.format(position + 1)}`}
                onClick={() => setIndex(position)}
                className="relative block h-14 w-[4.25rem] cursor-pointer overflow-hidden rounded-md border border-control-border aria-pressed:border-brand aria-pressed:ring-2 aria-pressed:ring-brand"
              >
                <ProductImage src={media.url} alt="" fill sizes="68px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
