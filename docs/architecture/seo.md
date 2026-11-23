# SEO implementation

## Rendering
Every customer-visible page is server-rendered (dynamic but SSR): catalog PLP/PDP, homepage,
about/contact CMS pages, cart/RFQ shells. No client-side content injection for primary copy.

## Metadata (per locale)
- `generateMetadata` per route: title, description, canonical, hreflang set
  (`/en`, `/fa`, `/zh-CN`, `x-default`), OpenGraph + Twitter cards.
- PDP titles: `"{Product name} | {Company}"`; description from translation `summary ?? description`.
- Catalog: faceted URL is canonicalized to `/catalog` (params are filtered server-side).

## Structured data (JSON-LD)
- PDP: `Product` (name, description, sku, brand placeholder `Industrial B2B Steel`, image).
- Organization JSON-LD sitewide from settings (name, contact email) — **only from configured
  settings; no fabricated address/phone/certifications**.
- BreadcrumbList on PDP. Validated by manual Rich Results inspection targets; production
  verification is a post-deploy manual step.

## Crawl control
- `src/app/robots.ts`: allow `/`, disallow `/admin`, `/account`, `/api`, `/cart`, `/rfq`, `/login`, `/register`; references `/sitemap.xml`.
- `src/app/sitemap.ts`: static routes ×3 locales + all **published** products ×3 locales with
  `xhtml:link` alternates; `lastModified` from `products.updated_at`; fault-tolerant (logs and
  returns static set if DB unreachable at build).

## hreflang
Emitted as `<link rel="alternate" hrefLang>` in every page head + sitemap alternates; verified
via curl against the running build.

## SEO admin module (`/[locale]/admin/seo`, permission `seo.manage`)
Locally computed, honest checks — **no Search Console data is fabricated**:
published-product count & demo flag, per-locale translation coverage, missing `seoTitle`,
images on all published products, trilingual CMS pages about/contact, FAQ count,
contact/bank settings completeness, sitemap/robots/JSON-LD status reminders.
Failing checks render ✕ with the exact count. Use it as a launch gate; fix content there, not by editing the checker.

## Not done / manual steps (production)
- Register property in Google Search Console + Bing; submit `/sitemap.xml` (DNS/HTML verification token needed).
- IndexWatch/rank tracking is out of scope.
- OG image is a generic brand image — no per-product generated OG yet.
- Core Web Vitals field data only after deployment (no fabricated metrics reported here).

## Verification performed
- `curl /sitemap.xml` — valid XML, alternates present. `curl /robots.txt` — rules correct.
- `<html lang dir>` correct per locale; hreflang links present on `/en`, `/fa`, PDPs; PDP `application/ld+json` ×2; `<title>` localized.
- fa/RTL screenshot review.
