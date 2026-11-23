# SEO Audit — 2026-11-23
Statuses: ✅ verified by execution · 🟡 implemented, not externally validated · ❌ absent/blocked

## Internationalization metadata
- `<html lang/dir>` correct per locale (fa → `dir=rtl`), smoke-verified ✅
- PDP `generateMetadata`: title (seoTitle ?? name), description (seoDescription ?? summary), canonical `/{locale}/product/{slug}`, hreflang for en/fa/zh-CN + x-default ✅ smoke PASS
  - 🟡 hreflang/canonical are wired **only on the PDP**; other public pages rely on defaults (no per-page canonical) — extend `alternates` to home/catalog/about/contact for consistent signals.
- Dict parity 224/224/224 ✅ (metadata strings are localized everywhere the dict is used)

## Structured data
- PDP emits JSON-LD (`application/ld+json` present, smoke PASS) — Product-type JSON-LD with name/description from the catalog row.
  - 🟡 JSON-LD content was validated for presence, **not** against Google's Rich Results test; offers/price currency consistency with the indicative-price model needs legal sign-off (B2B "price on request" pattern).

## Crawl support
- `/robots.txt` — static, allows crawl, references sitemap ✅ (200 by smoke)
- `/sitemap.xml` — static; contains seeded demo product URLs + core pages.
  - 🟠 Sitemap is **static** — new products/categories require a rebuild to appear; move to `app/sitemap.ts` dynamic generation before launch.

## On-page QA tooling (admin)
- `/admin/seo` panel (finance/SEO audience) reports per-locale missing meta, previously-missing-meta map, plus **new this cycle**: duplicate SEO titles across products, image-alt coverage count (queries product_images). Renders in browser ✅.
  - 🟡 These are heuristics (duplicate exact title; alt == ''), not a full crawl; no broken-link scan, no Core Web Vitals field data.

## Content integrity (demo-data caveat)
- 🔴 Every product is `demo: true` with illustrative prices/grades; titles/descriptions are marketing-grade placeholders. Publishing this to search indexes as-is misrepresents the business — replace catalog content with verified data (and update JSON-LD offers) before indexing is enabled in robots.txt.

## Accessibility/SEO overlap
- Skip link (`site.skip`) present in layout, `<main id="main">` used ✅; images via `next/image` with alt strings from catalog (alt coverage now measured in admin panel) 🟡; 🟠 alt completeness on seeded images not asserted to be 100 — the SEO panel counts missing alt (current value shown there, not hard-asserted).

## Ranking hygiene
- No keyword cannibalization analysis (demo catalog, one SKU family per product) 🟡
- No `og:image` / Twitter cards — social shares render bare 🟠
- No Search Console/Bing verification, no IndexNow, no analytics ❌ (business decision + accounts needed)
- Performance/Core Web Vitals unmeasured (see performance-audit.md) — CWV feeds ranking ❌

## Summary
Foundation (hreflang, canonical-on-PDP, JSON-LD presence, robots/sitemap, RTL) is real and smoke-tested. Launch readiness is blocked on: verified content (else SEO amplifies fiction), dynamic sitemap, per-page canonicals, and measurement. None of these is faked anywhere in the codebase.
