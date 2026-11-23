# Implementation Plan (living document)

Last updated: 2026-11-23 · Scope: "maximum working vertical slice in this sandbox" (user-selected), with honest reporting of remainder.

## Phase map (from brief §23)

| Phase | Content | This session |
|---|---|---|
| 1 Discovery | audit, research, decisions | ✅ Done (competitor benchmark; catalog images pending from user) |
| 2 Foundation | DB schema+migrations+seed, Better Auth + RBAC + lockout, i18n (en/fa/zh-CN + RTL), design tokens + dark mode, app shells, error/loading/404 states | ⏳ Starting |
| 3 Storefront | Homepage (CMS-driven sections, neutral claims), nav, catalog + parametric filters + search (PG FTS), product pages + JSON-LD, responsive + RTL | ⏳ Planned |
| 4 Commerce | Cart (cookie), RFQ submit, sales issue → proforma → customer accept → order+payment, proof upload (private), finance verify/reject (under_verification step), audit log | ✅ Done & e2e-verified |
| 5 Admin | Overview (real counts), products (create/publish), orders (transitions), quotations (issue), payments (under_verification/verify/reject), users (lock/unlock), settings (allow-listed), SEO module | ✅ Done |
| 6 Content & SEO | About/contact CMS pages (trilingual), metadata+hreflang+canonical+sitemap.xml+robots+JSON-LD; SEO admin dashboard = locally computed checks (no fabricated SC data) | ✅ Done |
| 7 Optimization | SSR everywhere, self-hosted fonts, minimal client JS, image sizing; Lighthouse/axe NOT run (recorded gap) | ⏳ Partial |
| 8 Verification | lint 0/0, typecheck clean, build green, unit 18/18, integration 1/1 (test DB), Playwright e2e commerce loop PASS, audit 0 critical | ✅ Done |

## Immediate next steps

1. Await user: catalog images (→ `/home/user/catalogs/`) + company details (name, city/address, phone/email, currency preference, verified product/price list or explicit OK for clearly-labeled demo data).
2. Phase 2 execution: Drizzle schema (identity, RBAC, catalog, commerce, payments, CMS/SEO, audit) → migration → seed (roles, permissions, neutral site settings, clearly-labeled demo products if approved).
3. Build storefront + admin vertical slice; keep files ≤200 lines (justify exceptions in decisions.md).
4. Verify: lint/typecheck/build/tests; record results in `docs/testing.md`; final report `docs/final-report-fa.md` (Persian).

## Documentation deliverables checklist

- [x] research/competitor-benchmark.md
- [x] research/catalog-analysis.md (pending images)
- [x] architecture/audit.md
- [x] architecture/implementation-plan.md
- [x] architecture/decisions.md
- [x] design-system.md, database.md, authentication.md, authorization.md, commerce-workflow.md, multilingual.md, seo.md, security.md, testing.md, deployment.md
- [x] final-report-fa.md (Persian)

## Standing rules

- Server-side authorization on every sensitive action; browser totals never trusted; monetary values in integer minor units / numeric(18,2) — never float.
- Payment receipt upload never marks order paid; only `finance.verify` can.
- Soft-delete/archive for commerce histories; FK + unique + check constraints + indexes; transactions around state changes; idempotency on submit endpoints.
- 200-line file budget per authored file (cohesive exceptions documented).
- No fake content: demo seed labeled; certificates/companies claims require user verification.
