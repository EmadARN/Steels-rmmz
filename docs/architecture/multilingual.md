# Multilingual architecture — en / fa / zh-CN

## Routing & negotiation
- Path prefix per locale: `/en`, `/fa`, `/zh-CN`. No GeoIP redirect; `/` issues a 307
  to the negotiated locale (cookie `preferred_locale` → `Accept-Language` → `en`)
  implemented in `src/proxy.ts` (Next 16 "proxy" convention, formerly middleware).
- Unknown locale segments → 404 via `notFound()`.
- Language switcher in header/footer links to the **same page** in the target locale
  (path-segment swap), preserving query string where practical.

## RTL
- `/fa/*` renders `<html lang="fa" dir="rtl">`; logical CSS properties throughout
  (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, …). Numbers stay `dir="ltr"` via `.tnum`.
- Font: self-hosted Vazirmatn (Persian), Inter (Latin); Chinese uses system CJK stack.

## Dictionaries & parity
- `src/i18n/{en,fa,zh-CN}.ts` — flat typed objects; `Dict` type derived from `en`.
  `fa.ts`/`zh-CN.ts` are checked against it at compile time (missing key = tsc error),
  which is how `under_verification`/`seo` parity was enforced.
- No hardcoded UI strings in components (audit: all labels flow from dictionaries;
  two intentional exceptions: admin-only English proof-upload strings were moved into dicts).

## SEO alternates
- Every page with metadata sets `alternates.canonical` + `alternates.languages`
  (`en`, `fa`, `zh-CN`, `x-default`) — home, PDP, catalog, about, contact.
- `sitemap.ts` emits `xhtml:link` alternates for every URL; `robots.ts` references the sitemap.
- OG locale mapped per dictionary; html `lang`/`dir` per locale.

## Validation & errors
- All server-action error surfaces translated (`form_error`, lockout, success pages).
- Money formatting via `Intl.NumberFormat` with `INTL_LOCALE` (en-US / fa-IR / zh-CN);
  IRR values render rial-accurate (no /100 scaling).

## Known limitations
- zh-CN typography not self-hosted.
- Pluralization rules are simple (no ICU MessageFormat); current strings don't need it.
- Product **content** (names/specs) is translated only where seeded; demo seed has full parity,
  but real catalog data must supply all three locales per product (SEO admin module flags gaps).
