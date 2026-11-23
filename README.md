# Industrial B2B Steel — Multilingual Storefront for a Steel Distributor

Production-grade B2B storefront scaffold for an industrial steel/stainless supplier:
parametric technical catalog → RFQ/cart → **sales-reviewed quotation** → proforma →
**manual bank-transfer** payment → **finance verification** → order processing.

- Trilingual: **English** (`/en`), **Persian/فارسی** (`/fa`, RTL), **Chinese** (`/zh-CN`) — full parity for UI, validation, SEO metadata & JSON-LD.
- No online payment gateway. Payment proofs **never** auto-mark an order paid; only the `payments.verify` permission can.
- RBAC + 4-failed-login lockout + audit logging throughout.
- PostgreSQL 17 + Drizzle ORM, Next.js App Router, server-side rendering everywhere customer-visible.

> ⚠️ **Honesty note:** every product in the seed is `demo: true` — an unverified demo catalog with neutral
> branding ("Industrial B2B Steel"). No prices, certificates, certifications or company claims are verified.
> These must be replaced with verified company data before production launch (see `docs/final-report-fa.md`).

## Quick start

Prereqs: Node.js ≥ 20.19, PostgreSQL ≥ 15 running locally (see `scripts-dev-setup.sh` for a reproducible local install), npm ≥ 10.

```bash
cp .env.example .env           # then edit secrets (see below)
npm ci
npm run db:migrate             # create/refresh schema (drizzle-kit migrate)
npm run db:seed                # roles, permissions, neutral settings, DEMO catalog
npm run dev                    # http://localhost:3000  (redirects to /en)
```

Create the first super-admin (never committed, via env):

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-password' ADMIN_NAME='Admin' npm run bootstrap:admin
```

Production:

```bash
npm run build && npm run start
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `start` | Next.js dev server / production server |
| `npm run build` | Production build (Turbopack) |
| `npm run lint` / `typecheck` | eslint / `tsc --noEmit` |
| `npm test` | Unit tests (vitest, `tests/unit`) |
| `npm run test:integration` | Integration test against **industrial_shop_test** DB — requires `DATABASE_URL=postgres://…/industrial_shop_test npm run test:integration` |
| `npm run db:migrate` | Apply migrations from `drizzle/` to `$DATABASE_URL` |
| `npm run db:seed` | Idempotent seed (roles, permissions, demo catalog) |
| `npm run bootstrap:admin` | Create/attach `super_admin` to `ADMIN_EMAIL` |
| `node scripts/e2e-smoke.mjs` | Full commerce-loop smoke test (Playwright, needs app on :3000 + super-admin) |

## Environment (`.env`)

| Var | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (app) |
| `BETTER_AUTH_SECRET` | Session secret — generate with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | Base URL of the app, e.g. `http://localhost:3000` |
| `NEXT_PUBLIC_SITE_URL` | Public origin; used for canonical/hreflang/sitemap and the `secure` flag of the cart cookie (https ⇒ secure) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | One-off for `bootstrap:admin` |

Never commit `.env` or `uploads/private/` (payment proofs). Both are git-ignored.

## Architecture at a glance

```
src/
  app/[locale]/            # all localized routes (storefront, account, admin)
    catalog/  product/     # PLP + PDP with hreflang/canonical/JSON-LD
    cart/  rfq/            # cart + RFQ submission
    account/               # RFQs, orders, proof upload
    admin/                 # dashboard: overview, products, orders, quotes, payments, users, settings, seo
    login/ register/
  app/sitemap.ts  robots.ts# generated from published products + static routes
  components/              # UI (layout, catalog, cart, account, auth, shared)
  db/                      # Drizzle schema (24 tables) + seed
  i18n/                    # en / fa / zh-CN dictionaries (type-checked parity)
  lib/                     # actions (server), states.ts (state machines), money.ts, security.ts, guard.ts, …
tests/                     # vitest unit + integration
docs/                      # research, architecture decisions, operations docs, final report
```

## Commerce workflow (state machines)

`Quotation(RFQ): draft → submitted → under_review → issued → accepted|rejected|expired`
`Order: awaiting_payment → confirmed → processing → ready_for_shipment → shipped → delivered`
`Payment: awaiting_transfer → proof_submitted → under_verification → verified|partially_paid|rejected`

Uploading a payment proof only ever moves `awaiting_transfer|rejected → proof_submitted`.
`verified` is reachable solely from `under_verification|partially_paid` via the
`payments.verify` permission. See `docs/architecture/commerce-workflow.md`.

## Documentation

| Doc | Contents |
|---|---|
| `docs/architecture/decisions.md` | ADRs (stack, Drizzle, branding, payment model, …) |
| `docs/architecture/database.md` | Schema overview & invariants |
| `docs/architecture/authentication.md` | better-auth, lockout, bootstrap |
| `docs/architecture/authorization.md` | RBAC matrix |
| `docs/architecture/commerce-workflow.md` | RFQ → proforma → payment state machines |
| `docs/architecture/multilingual.md` | Locales, RTL, dictionary parity, routing |
| `docs/architecture/seo.md` | hreflang/canonical/sitemap/JSON-LD/SEO admin module |
| `docs/architecture/security.md` | Headers, uploads, lockout, audit, rate limiting |
| `docs/architecture/design-system.md` | Tokens, typography, dark mode |
| `docs/architecture/testing.md` | What is tested, how, and known gaps |
| `docs/architecture/deployment.md` | Env, build, process, reverse proxy notes |
| `docs/final-report-fa.md` | **گزارش نهایی (فارسی)** — 15-section final report |

## Known limitations (honest)

- Demo catalog only; no verified company data yet (prices, certificates, bank details, contact info).
- Product images in `public/images/products/` are generic licensed illustrations — **not** evidence of stock.
- Playwright E2E smoke exists (`scripts/e2e-smoke.mjs`) but is not wired into CI.
- Rate limiting for public endpoints relies on framework defaults + better-auth lockout; no distributed limiter yet.
- `drizzle-kit` dependency has a moderate esbuild advisory (dev-only, no production impact); vitest was upgraded to 4.1.12 to clear critical advisories.
