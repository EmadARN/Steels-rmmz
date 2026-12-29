"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Circle, Cylinder, Layers3, Minus, ScanLine } from "lucide-react";
import { useState } from "react";
import type { ProductFamily } from "@/lib/product-families";

const icons = { sheet: Layers3, coil: Circle, bar: Minus, weldedPipe: ScanLine, seamlessPipe: Cylinder };

type Material = {
  family: ProductFamily;
  name: string;
  detail: string;
  image: string;
  action?: string;
  href: string;
};

export function MaterialShowcase({
  label,
  browseLabel,
  materials,
}: {
  label: string;
  browseLabel: string;
  materials: Material[];
}) {
  const [active, setActive] = useState(0);
  const material = materials[active];

  return (
    <div className="material-showcase">
      <div
        className="material-viewport"
        data-material={active}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const { width, height, left, top } = event.currentTarget.getBoundingClientRect();
          const style = event.currentTarget.style;
          style.setProperty("--material-x", `${((event.clientX - left) / width - 0.5) * -14}px`);
          style.setProperty("--material-y", `${((event.clientY - top) / height - 0.5) * -14}px`);
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.removeProperty("--material-x");
          event.currentTarget.style.removeProperty("--material-y");
        }}
      >
        {materials.map(
          ({ image, family }, index) =>
            index === active && (
              <div key={family} className="material-frame" data-current={index === active} aria-hidden="true">
                <Image
                  src={image}
                  alt=""
                  fill
                  quality={85}
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : undefined}
                  sizes="(min-width: 1300px) 690px, (min-width: 900px) 53vw, 100vw"
                />
              </div>
            ),
        )}
        <div className="material-meta">
          <div aria-live="polite" className="min-w-0">
            <div key={material.family} className="material-caption">
              <p>{material.name}</p>
              <span>{material.detail}</span>
            </div>
          </div>
          <Link
            href={material.href}
            className="material-open"
            prefetch={false}
            aria-label={`${material.action ?? browseLabel} — ${material.name}`}
          >
            <ArrowUpRight size={22} className="rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="material-options" role="group" aria-label={label}>
        {materials.map(({ name, family }, index) => {
          const Icon = icons[family];
          return (
            <button type="button" aria-pressed={active === index} onClick={() => setActive(index)} key={name}>
              <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
