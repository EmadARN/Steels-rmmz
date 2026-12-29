# Industrial B2B Steel — Multilingual Storefront for a Steel Distributor

Production-grade B2B storefront scaffold for an industrial steel/stainless supplier:
parametric technical catalog → RFQ/cart → **sales-reviewed quotation** → proforma →
**manual bank-transfer** payment → **finance verification** → order processing.

- Trilingual: **English** (`/en`), **Persian/فارسی** (`/fa`, RTL), **Chinese** (`/zh-CN`) — full parity for UI, validation, SEO metadata & JSON-LD.
- No online payment gateway. Payment proofs **never** auto-mark an order paid; only the `payments.verify` permission can.
- RBAC + 4-failed-login lockout + audit logging throughout.
- PostgreSQL 16 (Compose) + Drizzle ORM, Next.js App Router, server-side rendering everywhere customer-visible.

> ⚠️ **Honesty note:** every product in the seed is `demo: true` — an unverified demo catalog with neutral
> branding ("Industrial B2B Steel"). Production catalog pages, carts, RFQs and sitemap entries exclude these fixtures. Publish verified products and fill in company details before production launch.

## Storefront deployment

Panels, account sessions and the authentication API are disabled by default. Compose keeps them disabled. For later local panel development only, set PANELS_ENABLED=true and restart.

Create a private .env.production.local on the host with NEXT_PUBLIC_SITE_URL (the HTTPS origin), POSTGRES_PASSWORD and BETTER_AUTH_SECRET. Generate two independent values with openssl rand -hex 32. Set WEB_PORT if port 3000 is occupied. Keep secrets stable and back up PostgreSQL and uploads before upgrades.

```sh
docker compose --env-file .env.production.local up -d --build --wait
docker compose --env-file .env.production.local ps -a
```

Compose uses a new PostgreSQL 16 volume, applies migrations and binds web to localhost. Configure an HTTPS reverse proxy forwarding the original host and scheme. Rebuild after changing the origin. Import verified content before launch. On a fresh database only, run `docker compose --env-file .env.production.local run --rm migrate npm run db:seed` for initial roles, CMS and categories. Review the seeded copy. Demo products remain hidden. Contact and quotation requests are stored in PostgreSQL. Arrange monitoring while panels are closed.

## Quick start

Prereqs: Node.js ≥ 20.19, PostgreSQL ≥ 15 running locally (see `scripts-dev-setup.sh` for a reproducible local install), npm ≥ 10.

For Windows or a fresh local environment with PostgreSQL binaries installed, use an isolated project database:

```bash
npm ci --legacy-peer-deps
npm run db:local
npm run db:migrate
npm run db:seed
npm run db:verify
npm run dev
```

`db:local` finds PostgreSQL on PATH or under `C:/Program Files/PostgreSQL` (override with `PG_BIN`). It starts a project cluster on `127.0.0.1:55432`, creates the development and test databases, and writes generated credentials to `.env`. The previous `.env` is preserved in `.env.before-local-db`; the system PostgreSQL service is untouched. Data and credentials live in git-ignored `.local/postgres/`. After reboot, run `npm run db:local` again before starting the app. Use `npm run db:local:stop` to stop this cluster. Override the port with `LOCAL_DB_PORT` on first setup if needed.

Open `/en`, `/fa` or `/zh-CN` on `http://localhost:3000`. A bare `/` uses the saved language preference, then the browser's language priorities, then English. Language links retain the current page and query filters, including in the mobile menu and footer.

If you already have a configured PostgreSQL database, use your own `DATABASE_URL` instead:

```bash
cp .env.example .env           # then edit secrets (see below)
npm ci
npm run db:migrate             # create/refresh schema (drizzle-kit migrate)
npm run db:seed                # roles, permissions, neutral settings, DEMO catalog
npm run dev                    # http://localhost:3000 (Persian by default, remembers manual language selection)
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

| Command                                    | Purpose                                                                                                                                                                                                                                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev` / `start`                    | Next.js dev server / production server                                                                                                                                                                                                                                                  |
| `npm run build`                            | Production build (Turbopack)                                                                                                                                                                                                                                                            |
| `npm run lint` / `typecheck`               | eslint / `tsc --noEmit`                                                                                                                                                                                                                                                                 |
| `npm test`                                 | Unit tests (vitest, `tests/unit`)                                                                                                                                                                                                                                                       |
| `npm run test:integration`                 | Integration test against **industrial_shop_test** DB — requires `DATABASE_URL=postgres://…/industrial_shop_test npm run test:integration`                                                                                                                                               |
| `npm run db:migrate`                       | Apply migrations from `drizzle/` to `$DATABASE_URL`                                                                                                                                                                                                                                     |
| `npm run db:local` / `db:local:stop`       | Start/stop the isolated local PostgreSQL cluster                                                                                                                                                                                                                                        |
| `npm run db:seed`                          | Idempotent seed (roles, permissions, demo catalog)                                                                                                                                                                                                                                      |
| `npm run bootstrap:admin`                  | Create/attach `super_admin` to `ADMIN_EMAIL`                                                                                                                                                                                                                                            |
| `node scripts/e2e-smoke.mjs`               | Full commerce flow in Playwright. Set `BASE_URL` to the local test app, `DATABASE_URL` to its isolated database with a name ending in `_test` or `_e2e`, and `ADMIN_EMAIL` and `ADMIN_PASSWORD` to its test administrator credentials. Creates test requests, orders and payment proofs |
| `npm run smoke`                            | HTTP checks against the running app                                                                                                                                                                                                                                                     |
| `npm run smoke:browser`                    | Playwright checks for three-language rendering, filters, mobile menu, cart and localized 404s. Set `BROWSER_ENGINE` to `chromium`, `firefox` or `webkit` and install the selected browser first. On Chromium, `BROWSER_CHANNEL=msedge` uses an installed Edge                           |
| `node scripts/storefront-visual.mjs after` | Capture storefront viewports and write the verification report under `.local/checks/storefront/`. Set `BASE_URL` and optional `BROWSER_CHANNEL`. Enable WCAG scans with `STOREFRONT_AXE=1` when `axe-core` is available locally                                                         |

## Environment (`.env`)

| Var                                             | Purpose                                                                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`                                  | PostgreSQL connection string (app)                                                                                             |
| `BETTER_AUTH_SECRET`                            | Session secret — generate with `openssl rand -base64 32`                                                                       |
| `BETTER_AUTH_URL`                               | Base URL of the app, e.g. `http://localhost:3000`                                                                              |
| `NEXT_PUBLIC_SITE_URL`                          | Public origin; used for canonical/hreflang/sitemap and the `secure` flag of the cart cookie (https ⇒ secure)                   |
| `STOREFRONT_SHOW_FIXTURES`                      | Set to `true` only for an isolated production-mode preview with seeded test data. The dev server includes fixtures by default. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | One-off for `bootstrap:admin`                                                                                                  |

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
```

## Commerce workflow (state machines)

`Quotation(RFQ): draft → submitted → under_review → issued → accepted|rejected|expired`
`Order: awaiting_payment → confirmed → processing → ready_for_shipment → shipped → delivered`
`Payment: awaiting_transfer → proof_submitted → under_verification → verified|partially_paid|rejected`

Uploading a payment proof only ever moves `awaiting_transfer|rejected → proof_submitted`.
`verified` is reachable solely from `under_verification|partially_paid` via the
`payments.verify` permission.

## Known limitations (honest)

- Demo catalog only; no verified company data yet (prices, certificates, bank details, contact info).
- Product images in `public/images/products/` are generic licensed illustrations — **not** evidence of stock.
- Playwright E2E smoke exists (`scripts/e2e-smoke.mjs`) but is not wired into CI.
- Rate limiting for public endpoints relies on framework defaults + better-auth lockout; no distributed limiter yet.
- `drizzle-kit` dependency has a moderate esbuild advisory (dev-only, no production impact); vitest was upgraded to 4.1.12 to clear critical advisories.
