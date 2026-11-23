# Repository Audit — 2026-11-23

## 1. Starting state (before any modification)

- `/home/user` contained **no application code** — not a git repo. Hidden system entries only (`.config/`, `.npm/`, `.sudo_as_admin_successful`), preserved untouched.
- No `prisma/schema.prisma`, no README, no lockfile, no tests, no docs, no database.
- Toolchain detected: Node v20.20.2, npm 10.8.2, network → npmjs registry reachable (PONG 141 ms), no Docker, sudo available (PostgreSQL 17 installed via apt this session), 2 vCPU / ~2 GB RAM sandbox.
- PostgreSQL: running on 127.0.0.1:5432; database `industrial_shop`, role `shop_dev` (dev-only password in local `.env`, gitignored). No production data exists; all migrations target dev/test only.

## 2. Actions taken so far (chronological)

1. Environment scan → greenfield confirmed.
2. Research: Titan Steel Hub palette extracted from live CSS/HTML; Iranian refs (ahanonline, ahantime, ahanspot, ahanzone) and international refs (mcmaster, metalsupermarkets, ryerson) examined → `docs/research/competitor-benchmark.md`. LinkedIn not examined (see limitations there).
3. Catalog images: **not supplied** → `docs/research/catalog-analysis.md` marks them pending; nothing invented.
4. Scaffold: `create-next-app@16.4.6` (TypeScript, Tailwind v4, App Router, src-dir) merged into repo root; name set to `industrial-b2b-shop`; extra deps installed (see decisions.md dependency ledger); `next.config.ts` hardened with baseline security headers; experimental `cacheComponents`/`partialPrefetching` disabled.
5. git initialized; baseline commit pending after Phase-1 docs.

## 3. Requirements inventory & classification

Everything requested by the brief is currently **Missing**, except where noted. No pre-existing component was found, modified, or deleted.

| Area | Status |
|---|---|
| Repo/tooling/lint/build | Missing → **Implemented this session** (scaffold builds pending verification) |
| i18n architecture (en/fa/zh-CN, RTL) | Missing |
| Design system (tokens, dark mode) | Missing |
| Authn/Authz (Better Auth, RBAC, lockout) | Missing |
| Database schema/migrations/seed | Missing |
| Storefront (home, catalog, PDP, search, filter) | Missing |
| Cart / RFQ / quotation / order / proforma / manual payment | Missing |
| Customer account | Missing |
| Admin dashboard & modules | Missing |
| CMS/page builder/blog/news/media | Missing |
| SEO (metadata, hreflang, sitemap, JSON-LD, redirects) | Missing |
| Notifications/email | Missing |
| Tests (unit/integration/E2E) | Missing |
| CI/deployment docs | Missing |

## 4. Risks identified

- **Data fabrication risk** (no company data yet) → neutral, CMS-editable neutral copy only; demo seed marked unverified; no prices/certs asserted.
- **Scope risk**: full spec is multi-month; this engagement delivers a working vertical slice + documented remainder (see final report, honest status).
- **Auth secret/prod env**: dev-only credentials; production secrets belong to deployment environment (never committed).
- **drizzle-kit audit**: 4 moderate dev-only vulnerabilities (esbuild chain); runtime production deps audit clean (`found 0 vulnerabilities` for prod-only pass). Tracked in decisions.md ADR-012.
- **Sandbox limits**: 2 GB RAM — build/test parallelism limited; Playwright browsers may be heavy; will verify what is feasible and report blocked items honestly.

## 5. Junk/legacy to avoid

- `public/*.svg` default Next assets (to be replaced by our own icons).
- `AGENTS.md` scaffold note (kept, harmless).
- `.next/` excluded via .gitignore.

## 6. Definition of done for this audit

- [x] Inventory written
- [x] No working user code destroyed (there was none)
- [x] Smallest safe path documented (implementation-plan.md)
- [ ] → Phase 2 (foundation) execution
