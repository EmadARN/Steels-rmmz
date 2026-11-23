# Testing & verification

## Automated (all run, results real)

### Unit — `npm test` (vitest 4.1.12)
`tests/unit/states.test.ts` (12 tests): RFQ/Order/Payment transition legality +
invariants (e.g. `verified` reachable solely from `under_verification|partially_paid`;
terminal states have no outgoing transitions; all declared targets are known states).
`tests/unit/money.test.ts` (6 tests): `lineTotal` milli-quantity exactness (2.5 × 1,000,000 = 2,500,000),
rejection of invalid qty/price/NaN, `sumMinor` null-tolerance, `formatMinor` IRR rial scaling,
graceful fallback on bad currency.
**Result: 18/18 pass.**

### Integration — `npm run test:integration`
`tests/integration/security.test.ts`: against `industrial_shop_test` (migrated copy of the schema).
Creates a user, asserts 4 failures lock the account (`isLocked === true`), `resetFailures` clears
lock **and** counter, deletes all trace rows. Requires
`DATABASE_URL=postgres://shop_dev:…@127.0.0.1:5432/industrial_shop_test npm run test:integration`.
**Result: 1/1 pass.**

### End-to-end (scripted, not in CI)
`scripts/e2e-smoke.mjs` (Playwright 1.57.0, Chromium): registers a fresh customer, adds a demo
product to cart, submits RFQ → admin marks under review → issues quotation (IRR 1,450,000) →
customer accepts → order + payment created → customer uploads a PNG proof → admin starts
verification → verifies → **DB-verified**: payment `verified`, order `confirmed`.
Run with app on :3000 + super-admin `admin@example.com` (bootstrap). **Result: PASS (2026-11-23).**
Screenshots written to /tmp (not committed).

### Lint / types / build
`npm run lint` — 0 errors, 0 warnings. `npm run typecheck` — clean. `npm run build` — succeeds
(Next 16.4.6/Turbopack, 53 static pages + SSR routes). `npm ci` reproducible from lockfile.
`npm audit` — 0 critical (vitest upgraded 3.2.4 → 4.1.12); 4 moderate, dev-only (see security.md).

## Manual verification performed
- fa/RTL layout + theme toggle; catalog filters; PDP add-to-cart; RFQ submit; admin queues;
  settings save; proof upload → queue → verify (see e2e).
- `/en`, `/fa`, `/zh-CN` return 200; `<html lang dir>`; hreflang; sitemap/robots; JSON-LD presence.
- 4× wrong password via API ⇒ HTTP 423 `ACCOUNT_LOCKED`.
- Admin area gated: unauthenticated → redirect to login; wrong permission → forbidden view.

## Known gaps (not done)
- No component/snapshot tests; no visual regression; no accessibility audit tool run (axe) yet.
- No load/perf testing; Lighthouse not run in this environment (headless Chromium present; not wired).
- Playwright smoke not in CI; CI pipeline does not exist yet (no git remote configured).
- Email flows untestable (no SMTP); lockout timing uses real clock (no fake timers).
- `integrated` suite does not cover payment money-path (verifyPaymentAction) — covered only by e2e script.
