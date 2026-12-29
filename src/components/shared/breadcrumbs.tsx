import { siteOrigin } from "@/lib/brand";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

type Crumb = { label: string; href?: string };

export function Breadcrumbs({
  label,
  items,
  canonical,
}: {
  label: string;
  items: Crumb[];
  canonical?: string;
}) {
  const base = siteOrigin;
  const schema = canonical
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map(({ label: name, href }, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name,
          item: new URL(href ?? canonical, base).href,
        })),
      }
    : undefined;
  return (
    <nav aria-label={label} className="store-meta">
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      )}
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map(({ label, href }, index) => (
          <li key={index} className="flex min-w-0 items-center gap-2">
            {index > 0 && <ChevronRight size={14} className="shrink-0 rtl:scale-x-[-1]" aria-hidden="true" />}
            {href ? (
              <Link href={href} prefetch={false} className="min-w-0 break-words soft-link">
                <bdi>{label}</bdi>
              </Link>
            ) : (
              <span aria-current="page" className="min-w-0 font-semibold break-words text-text">
                <bdi>{label}</bdi>
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
