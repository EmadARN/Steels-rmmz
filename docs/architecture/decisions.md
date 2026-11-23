# Architecture Decision Records

Date: 2026-11-23 · Status: Accepted unless noted

**ADR-001 Greenfield.** `/home/user` was empty (not even a git repo). No pre-existing working systems to preserve; "incremental" applies from our first commit. All brief features are new.

**ADR-002 Stack baseline.** Next.js `16.4.6` + React `19.3.1` (both latest stable as of 2026-11-23, verified on npm). TypeScript pinned to `^5` (registry latest is `7.0.2`; Next 16/tooling ecosystem is not yet qualified against TS 7 — we adopt 5.9.x and revisit deliberately; documented deviation from "latest"). App Router; RSC by default; Server Actions + Route Handlers; `src/` layout.

**ADR-003 PostgreSQL 17 (local).** Installed via apt this session; service on 127.0.0.1:5432; DB `industrial_shop`, role `shop_dev` with dev-only password (in gitignored `.env`). `pg_isready` OK; role/DB created without touching any existing cluster. No destructive operations permitted against any environment. Tests will use a dedicated `industrial_shop_test` database.

**ADR-004 Experimental flags disabled.** create-next-app@16 enables `cacheComponents` + `partialPrefetching`. Disabled: they change rendering/caching semantics for dynamic, authenticated, and per-quote data; correctness and predictability preferred; may re-enable after measurement on public catalog routes only.

**ADR-005 Drizzle ORM is the single source of truth** (schema in `src/db/schema/`, migrations via `drizzle-kit`). The brief's `prisma/schema.prisma` reference does not exist here; introducing Prisma would create two ORM migration systems — rejected. Typed typed specifications use normalized tables (`material_grades`, `standards`, `attribute*`) + a constrained JSONB column for rarely-queried long-tail specs (GIN index), never a single unstructured text blob.

**ADR-006 Better Auth** (`1.7.27`) for authentication (email/password, session cookies, httpOnly/secure/sameSite=lax). No competing auth system. Server-side session checks in middleware/server helpers; lockout after 4 failed attempts within 15 min (temporary, admin-unlockable, logged; generic errors; no user-enumeration) — requirement per brief §11.2.

**ADR-007 Manual bank transfer only.** No payment gateway in v1; architecture keeps a `payments` table with `provider` discriminator (`manual|gateway_future`) so a gateway can be added without schema rewrite. Receipt upload ≠ paid; only finance role may transition `under_verification → verified|rejected`. Money stored as `numeric(18,2)` + integer minor units in code; totals recomputed server-side.

**ADR-008 Visual identity.** Titan Steel Hub served CSS/HTML evidence: deep navy `#021D49`, `#010917`/`#040E21` darks, slate `#39436B`/`#404A5D`, Tailwind-like neutrals, success `#00A86B`. We adopt the *navy family* as reference and shift it into our own "Steel & Signal" system: primary deep steel blue (≈ #0F4C81 family, final in design-system.md), near-black slate surfaces, restrained amber accent for key CTAs, success/warning/error semantic tokens, AA contrast in light+dark. No Titan/copy assets reused.

**ADR-009 emilkowalski/skills.** Repo reviewed (github.com/emilkowalski/skills, main @ 64eb3de, Nov 2026). It is a Claude-Code skill pack (`npx skills@latest add emilkowalski/skills`), not an npm dependency of the app; blind installation rejected. Adopted principles by reading: restraint in motion, transform/opacity-only animation, `prefers-reduced-motion`, performance cheatsheet guidance. `skills/` may be installed later for editor assistance only; the app itself stays dependency-clean. Noted: motion 14.2+ hardware-accelerates x/y/scale/rotate on HTML elements.

**ADR-010 Dependency ledger & audit.** All versions exact-pinned; install logs clean. eslint upgraded 9→**10.15.0** (9.39.5 deprecated; eslint-config-next@16.4.6 peers `eslint >=9`, Node ^20.19 OK). drizzle-kit@0.31.11 chain reports **4 moderate** dev-only advisories (esbuild/esm-loader); production deps pass `npm audit --omit=dev` with 0. No `--force`/`--legacy-peer-deps` used. React pinned 19.3.1, Next 16.4.6, Tailwind 4.3.3 (+`@tailwindcss/turbopack`), zod 4.6.7, drizzle-orm 0.45.4 / drizzle-kit 0.31.11, better-auth 1.7.27, pg 8.23.1, motion 14.14.0, TanStack Query 5.108.3 / Form 1.33.5, lucide-react 1.78.0, recharts 3.11.0, sonner 2.0.8, embla-carousel-react 8.6.0, date-fns 4.4.0, clsx/tailwind-merge/cva. `npm run lint|build` adapters: scaffold uses `eslint` directly; `typecheck` script to be added.

**ADR-011 Catalog search.** PostgreSQL built-in full-text search (`tsvector`/`tsquery` + GIN) and `jsonb_path_ops` for attributes; no external search cluster until measured need (brief permits evaluate-when-justified). Facet filters are parameterized attribute predicates, not string matching.

**ADR-012 Uploads.** Product/media images → public `public/uploads` (or object storage later, WebP, dimension-reserved); payment proofs & certificates → **private** storage outside web root, served only via authorized route handler with `Content-Disposition` + authZ check; mime+size validation (≤5 MB images, ≤10 MB PDFs); randomized filenames; audit-logged access.

**ADR-013 Inventory semantics.** `inventory_records` are informational by default; reservation happens only at **quotation acceptance** (not at inquiry/cart); release on expiry/rejection/cancellation; oversell prevented by transaction + conditional `UPDATE … WHERE on_hand - reserved >= qty`; no indefinite holds.

**ADR-014 i18n.** Locales `en` (LTR, default), `fa` (RTL), `zh-CN` (LTR). Route prefix `/[locale]/…`; dictionaries co-located per namespace; `dir`/`lang` on `<html>`; logical CSS properties; locale-aware numerals/dates via `Intl`; hreflang + x-default; per-locale validation zod schemas; missing-translation detector in admin (later phase). Persian technical copy keeps Latin grade/standard tokens (316L, ASTM A312).

**ADR-015 File-size budget.** Authored code ≤200 lines/file; cohesive exceptions must be justified in this file (none yet). Generated/lock files excluded from budget.

**ADR-016 State machines.** Quotation / Order / Payment statuses per brief §10.3 implemented as explicit transition tables enforced in server actions with transactions + audit events; impossible combinations rejected with 409.

**ADR-017 Seed policy.** Seed = roles, permissions, settings (empty-safe), locale dictionaries health check, and — only if user approves — clearly-labeled **demo products marked `demo: true`**, never presented as real stock. First admin via `scripts/bootstrap-admin.ts` (env-provided email+password), never hardcoded.

**ADR-018 E2E honesty.** Playwright install will be attempted; if the sandbox cannot run browsers, E2E is reported as blocked with exact reason — never marked passed.
