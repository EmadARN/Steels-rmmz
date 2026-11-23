# Test Results — 2026-11-23 (UTC ~14:05)
Every claim below maps to a command executed on this machine against production build (`next start` :3000) or the `industrial_shop_test` database. Raw tail outputs included.

## Unit — `npm run test`
```
 ✓ tests/unit/money.test.ts (6 tests)
 ✓ tests/unit/states.test.ts (12 tests)
 Test Files  2 passed (2)   Tests  18 passed (18)
```
Coverage scope: integer money math (`lineTotal`, `sumMinor`, `formatMinor` incl. IRR no-scaling), state-machine transitions (RFQ/order/payment) — **no coverage of server actions, DB queries, React components, or pages** (honest gap).

## Integration — `DATABASE_URL=…/industrial_shop_test npm run test:integration`
```
 ✓ tests/integration/security.test.ts (1 test)  53ms
 Test Files  1 passed (1)   Tests  1 passed (1)
```
4-failed-login → lock → reset cycle, run against `industrial_shop_test` (never dev). Script fixed today: previously `vitest run tests/integration` found zero files (include pattern) — now `VITEST_ALL=1`.

## Full suite — `VITEST_ALL=1 npm run test:all`
```
 Test Files  3 passed (3)   Tests  19 passed (19)
```

## Smoke (storefront) — `BASE_URL=http://localhost:3000 npm run smoke`
All checks PASS: 200s across /fa /zh-CN /catalog(en/fa/zh) /PDP(en/fa) /about /contact /cart /login /register /rfq/success /robots.txt /sitemap.xml /en/admin /en/account; `/does-not-exist` → 307; `/en/does-not-exist` → 404; PDP JSON-LD ✅; PDP hreflang ✅ (case-insensitive matcher); fa `dir=rtl` ✅. `SMOKE OK`.

## Smoke (admin panel) — `ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=… npm run smoke:panel`
33/33 PASS: routes `admin, products, orders, quotes, payments, users, settings, seo, categories, customers, contacts` × locales `en, fa, zh-CN`. `SMOKE:PANEL OK`.
Note: script now sends `Origin` header — bare Node `fetch` is rejected by better-auth with `MISSING_OR_NULL_ORIGIN` (403). curl-based probes confirmed same.

## Build/type/lint gates
- `npm run build` ✅ PASS (Next 16.4.6, 74/74 static pages; routes listed in regression-results.md)
- `npm run typecheck` ✅ · `npm run lint` ✅ (0 problems)
- `npm run db:verify` ✅ (25/25)

## Browser/e2e probes (Playwright, ad hoc this session)
- Contact form submit → persisted → admin sees → mark handled (DB confirms `handled`).
- Invoice page renders `ORD-2026-00003` with settings-missing banner.
- Password reset request → token → rotate → replay rejected. Admin password restored to `Admin!2026Secure`.
- Anon `/admin` → sign-in render (no data) confirmed at mobile viewport.
- Responsive overflow probe: 0 px on 12 page×viewport combos.

## Not run / no evidence
- `scripts/e2e-smoke.mjs` full commerce-loop as a suite (superseded this session by targeted probes).
- Visual regression, load, a11y automation, browser matrix.
- `npm audit fix` — deliberately not applied (breaking; see security-audit.md).

## Verdict
All committed automated tests pass; manual probes pass; known coverage thin spots are documented above — no green checkbox hides an untested claim.
