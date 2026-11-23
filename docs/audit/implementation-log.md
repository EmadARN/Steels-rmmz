# Implementation Log — audit cycle → completion
Updated 2026-11-23. Chronological; older history condensed. Commit hashes refer to this repo's `main`.

## Initial build (committed `53426e0`)
- Trilingual (en/fa/zh-CN, RTL for fa) production skeleton: Next.js 16.4.6 (App Router, Turbopack) + PostgreSQL 17 + Drizzle ORM + better-auth 1.7.27 + Tailwind v4.
- Parametric demo catalog (9 products, `demo: true`), category/filter/sort/pagination, PDP with JSON-LD.
- Cart as server-side indicative request; RFQ submit → sales review → quotation state machine → accept → order → manual bank-transfer proof → finance verification (`payments.verify`) → confirmed.
- Admin panel: dashboard, products (publish/create), orders, quotes, payments, users (unlock), settings, SEO; RBAC via `requirePermission`; 14 permissions/8 roles seeded; lockout after 4 failed logins (15 min).
- Money in integer minor units (IRR rials); `lineTotal`/`sumMinor`/`formatMinor` exact-integer.
- `docs/architecture/*` (13 docs), README, seed + migrations, `scripts/e2e-smoke.mjs` (ad hoc commerce-loop proof).

## Docs pass (`520becd` → folded) and Persian report (`c43e985`)
- Research + architecture docs hardened; `docs/final-report-fa.md` added (15 sections, honest blockers).

## Feature completion batch (`9291ab1`, this cycle)
- **Auth lifecycle:** forgot-password request (generic response, no enumeration), reset via better-auth single-use token (1 h TTL), account settings page with change-password; login page links to forgot; i18n keys added (en/fa/zh-CN).
- **Mailer:** `src/lib/auth.ts` `sendPasswordResetMail` — log-mode only; audit `mail.password_reset_link` with `delivered:false`. Verified: request → generic 200 → `verification` row created (`reset-password:<token>`, 1 h TTL) → token redeemed → password rotated → replay rejected (`INVALID_TOKEN`). Admin password restored to `Admin!2026Secure` after test.
- **Contact intake:** `contact_requests` table (`drizzle/0001_contact-requests.sql`, applied to `industrial_shop` + `industrial_shop_test`); `submitContactAction` (zod, honeypot `website` silently dropped, audit); `/fa/contact` form e2e-verified submitting and appearing in admin.
- **Admin additions:** `/admin/categories` (counts, create, enable/disable — gated `products.manage`), `/admin/customers` (RFQ/order counts, search), `/admin/contacts` (triage, `contacts.view`; seed extended to grant it to sales/content_editor/super_admin). All permission-gated, `force-dynamic`.
- **Proforma invoice:** `/{locale}/account/orders/[id]/invoice` — company/bank from settings (with visible warning when settings absent), lines joined via `order.rfqId → rfqs → rfqItems`, owner-or-finance access, print CSS. Page renders with `ORD-2026-00003`.
- **SEO panel:** duplicate-SEO-title and missing-image-alt checks appended.
- **Resilience:** `global-error.tsx` (trilingual 500 w/ retry), `global-not-found.tsx` (trilingual 404; `experimental.globalNotFound: true` in `next.config.ts`).
- **Scripts:** `db:verify` (25-table required list corrected to real schema, incl. `contact_requests`), `smoke` (route/JSON-LD/hreflang/RTL/404 checks — hreflang check fixed to case-insensitive because React renders `hrefLang`), `smoke:panel` (11 admin routes × 3 locales with Origin header — bare Node fetch gets `MISSING_OR_NULL_ORIGIN` from better-auth), all GREEN.
- **`test:integration` fixed** to actually run (`VITEST_ALL=1`); verified PASS (lockout cycle on `industrial_shop_test`).
- **Verification-db false positive removed** (`order_items` requirement was stale; no such table by design).

## Discipline refactor (`34ac0d7`)
- `lib/actions/admin.ts` split → `admin.ts` (200 lines exactly), `admin-taxonomy.ts` (categories/contacts), `shared.ts` (`localeOf`/`back`); pages updated; gates re-run green.

## Pending (not done / not claimed)
- Nothing in `docs/audit/` predates today except this log.
- e2e Playwright commerce-loop script not committed (ad hoc only).
- No real email, payment gateway, or search provider — see missing-features.md.
