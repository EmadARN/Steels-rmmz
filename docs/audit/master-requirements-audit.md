# Master Requirements Audit — Industrial B2B Steel
Generated 2026-11-23 (~14:10 local). Scope: the MASTER PROMPT brief (production-grade trilingual B2B steel storefront: audit → implement → verify → document). Statuses are based only on executed checks; see regression-results.md / test-results.md for raw evidence.

Legend: ✅ DONE (verified) · 🟡 PARTIAL (done with gaps) · ❌ MISSING · ⛔ BLOCKED/OUT OF SCOPE

| # | Requirement | Status | Evidence / notes |
|---|---|---|---|
| 1 | Trilingual UI en/fa/zh-CN with full parity | ✅ | 224 keys per locale, programmatic parity check (zero missing), RTL verified by smoke assertion `fa is RTL` |
| 2 | Parametric technical catalog (grade/standard/dimensions) | ✅ | Catalog filters, sort, pagination, PDP with structured specs; demo data only |
| 3 | RFQ → quotation → proforma → manual payment → finance verification workflow | ✅ | State machines in `src/lib/states.ts` (12 unit tests); payment proof **never auto-marks paid** — only `payments.verify` permission can; e2e loop historically PASS (order ORD-2026-00003 confirmed via verified payment in dev DB); proforma invoice page added |
| 4 | RBAC with roles/permissions guard on every admin surface | ✅ | `requirePermission` on all admin pages + server actions; 14 permissions, 8 roles seeded; smoke:panel 33/33 authenticated 200s; anon `/admin/*` renders login, never data |
| 5 | Authentication incl. forgot/reset/change password | 🟡 | better-auth credentials + 4-fail lockout (integration-tested) + reset & change-password flows implemented and browser-verified; **reset mail is LOG-MODE ONLY** — no SMTP/transactional provider configured, nothing is actually delivered (see security-audit.md) |
| 6 | Admin panel: products, orders, quotes, payments, users, settings, SEO | ✅ | 11 routes × 3 locales all render 200 (smoke:panel); categories/customers/contacts added this cycle |
| 7 | Audit logging of privileged/sensitive actions | ✅ | `audit_events` written by all mutation actions (22 rows in dev DB) incl. auth.lockout, settings.update, payment.verify, contact.handled, mail.password_reset_link (delivered:false) |
| 8 | Payment-proof upload & finance-only verification | ✅ | Private `uploads/private/`, random stored names, MIME allowlist jpg/png/pdf (client-supplied — see security-audit gap), 10 MB cap, RBAC-gated download route with path-prefix check + audit on download |
| 9 | SEO: metadata, hreflang, JSON-LD, sitemap/robots, SEO QA tooling | 🟡 | PDP title/description/canonical/hreflang + JSON-LD verified by smoke; sitemap.xml + robots.txt live; admin SEO panel now flags duplicate titles & missing image alt; no external indexing validation done, no OG-image generation, canonical only on PDP |
| 10 | Proforma invoice per order | ✅ | `/{locale}/account/orders/[id]/invoice` — settings-driven company/bank block, access = owner or orders.view/payments.verify/super_admin, print CSS, renders with `ORD-2026-00003` in browser check |
| 11 | Contact form persisted + triaged in admin | ✅ | `contact_requests` table (both DBs), honeypot, audit, `/admin/contacts` mark-handled verified e2e |
| 12 | File-length discipline (≤200 lines) | ✅ | All `src` files ≤200 lines (admin.ts split into `admin.ts`/`admin-taxonomy.ts`/`shared.ts` at exactly 200/49/shared) |
| 13 | Tests: unit + integration + smoke + panel | 🟡 | 18 unit + 1 integration PASS; `npm run smoke` + `smoke:panel` green; **coverage is thin** (money, state machines, lockout only); no e2e suite in CI (scripts are manual) |
| 14 | Docs: audit trail + Persian final report | ✅ | `docs/audit/` (this folder), `docs/final-report-fa.md`, 13 architecture docs, README |
| 15 | Production build health | ✅ | `npm run build` PASS — Next 16.4.6 Turbopack, 74 static pages, all routes compile; typecheck PASS; lint 0 problems |
| 16 | Security hardening | 🟡 | Headers set; lockout; RBAC; private uploads; gaps: no CSP/HSTS, no magic-byte sniffing on uploads, dev credentials still present in dev DB, npm audit 4 moderate (dev-only chain) — see security-audit.md |
| 17 | Launch-readiness of company data | ❌ | **Blocked on the business**: demo catalog, neutral branding, placeholder bank/contact/settings, `demo: true` on all products. See missing-features.md |
| 18 | Email delivery (transactional) | ❌ | Not configured by design — reset link logged, never emailed. Needs provider (e.g. SMTP/API) + verified domain before launch |
| 19 | Payment gateway / online payment | ⛔ | Explicitly out of scope by product decision: manual bank transfer only, finance verification |
| 20 | Performance validation under load | ❌ | Never measured. SSR everywhere, no CDN, no load test — see performance-audit.md |
| 21 | Error/404 boundaries | ✅ | `global-error.tsx` (trilingual, retry), `global-not-found.tsx` (trilingual 404, enabled via `experimental.globalNotFound`), per-locale boundaries exist |
| 22 | E2E commerce loop proof | 🟡 | Verified manually via browser/curl this engagement (RFQ→accept→order→proof→verify); no checked-in automated e2e regression (Playwright scripts were ad-hoc and removed/not committed) |

## Summary
- ✅ DONE: 12 · 🟡 PARTIAL: 7 · ❌ MISSING/BLOCKED: 3 (all business-data or infra decisions, none silently skipped)
- Nothing above is claimed without an executed check this or a prior session; where a claim rests on an older session's run it is marked as such in the relevant audit file.
