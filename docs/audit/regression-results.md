# Regression Results — 2026-11-23 (this session, production build on :3000)
All outputs below are from actual runs today unless noted. App served by `next start` on :3000 (log `/tmp/next9.log`).

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | ✅ PASS (0 errors) |
| Lint | `npm run lint` | ✅ PASS (0 errors, 0 warnings; earlier `eq`/unused `Link` warnings fixed, `global-not-found` anchor allowed via scoped eslint-disable comment) |
| Unit tests | `npm run test` | ✅ 18/18 (money 6, states 12) |
| Integration tests | `DATABASE_URL=…/industrial_shop_test npm run test:integration` | ✅ 1/1 (4-fail lockout + reset, on `industrial_shop_test`) |
| Full suite | `VITEST_ALL=1 npm run test:all` | ✅ 19/19 |
| Build | `npm run build` | ✅ PASS — Next 16.4.6 Turbopack, 74/74 static pages, 40 routes incl. `/account/orders/[id]/invoice`, `/admin/{categories,customers,contacts}`, `/forgot-password`, `/reset-password` |
| DB verify | `npm run db:verify` | ✅ 25/25 tables, 9 products, 8 roles, 14 permissions |
| Smoke (storefront) | `BASE_URL=http://localhost:3000 npm run smoke` | ✅ PASS incl. JSON-LD present, hreflang present (case-insensitive), fa RTL, `/does-not-exist` → 307, `/en/does-not-exist` → 404 |
| Smoke (admin panel) | `ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=… npm run smoke:panel` | ✅ 33/33 — 11 admin routes × en/fa/zh-CN |
| Forgot→reset flow | curl request → DB row → redeem → replay | ✅ generic 200, 1 h TTL `verification` row, sign-in with rotated password 200, replay `INVALID_TOKEN` (admin password restored afterwards) |
| Contact flow | Playwright: `/fa/contact` submit → admin `/en/admin/contacts` | ✅ row persisted (`contact_requests #1`), success banner shown, admin list shows it, "Mark handled" flips status (DB confirms `handled`) |
| Invoice | Playwright screenshot `/en/account/orders/3/invoice` | ✅ page renders `ORD-2026-00003`, settings warning banner present, print CSS appended |
| SEO panel | browser `/en/admin/seo` | ✅ new checks render: "Duplicate SEO titles", "Image alt text present" |
| Global 404 | curl `/en/no-such-route-xyz` | ✅ 404 + trilingual body (`Page not found · صفحه یافت نشد · 页面不存在`) |
| npm audit | `npm audit` | ⚠️ 4 moderate — `drizzle-kit`→`@esbuild-kit/*`→`esbuild ≤0.24.2` chain. **Dev-only** (migration tool, not shipped). `--force` fix would downgrade drizzle-kit (breaking) — deliberately not applied. Previously cleared criticals by vitest 4.1.12 upgrade. |
| Responsive | Playwright overflow probe 390/820/1440 × fa-home/catalog/PDP/contact | ✅ 0 px horizontal overflow on all 12 combinations |
| i18n parity | programmatic dict flatten | ✅ en=fa=zh-CN=224 keys, zero missing either direction |
| File length | `find src … wc -l` | ✅ max = 200 (`src/lib/actions/admin.ts`) |

## Known-flaky / not run
- `scripts/e2e-smoke.mjs` (ad-hoc Playwright commerce loop) — not part of today's gated run; the loop was validated in-session via targeted browser probes instead.
- No load/stress test, no browser-matrix, no screen-reader run.
- Anon `/admin/*` returns **200 with the login screen** (by design — no data leaks); smoke:panel logs in first. Do not mistake 200-anon for an auth bypass; verified separately.
