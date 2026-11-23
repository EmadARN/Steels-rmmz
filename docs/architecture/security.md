# Security

## Transport & headers (`next.config.ts`)
`X-Content-Type-Options: nosniff` · `X-Frame-Options: DENY` · `Referrer-Policy: strict-origin-when-cross-origin` ·
`Permissions-Policy: camera=(), microphone=(), geolocation=()` · `poweredByHeader: false`.
HSTS is expected at the TLS-terminating reverse proxy (documented in deployment.md), not in app code.

## AuthN/AuthZ
See `authentication.md` / `authorization.md`. Server-side checks only; nav filtering is cosmetic.
4-failure lockout (15 min), audit on lockout/unlock/bootstrap, timing-safe better-auth password hashing (scrypt/argon per better-auth defaults).

## Input validation
- zod on every server action (admin & account & RFQ); file upload validated server-side
  (extension + MIME allow-list jpg/jpeg/png/pdf, ≤10 MB, random stored name, path containment).
- Quantities: `number` with `Math.min(…, 1_000_000)` caps; cart JSON cookie shape re-validated on every read.
- Money: integer minor units; server recomputes all totals; client prices never trusted.
- SQL: Drizzle parameterized queries only; one raw `sql` fragment for interval math and `not exists` (no user input).
- HTML injection: React escaping by default; no `dangerouslySetInnerHTML` anywhere.

## Payment proofs
Stored outside `public/` in `uploads/private/` (git-ignored). Served exclusively by
`/admin/payments/[id]/doc/[docId]` which requires `payments.verify`, verifies the resolved path
stays inside the private dir, sends `no-store`, and audits every download.

## CSRF
Server actions use Next's origin checking; better-auth uses its own CSRF protection on auth endpoints;
state-changing GET routes do not exist.

## Secrets & data
`.env` git-ignored; `.env.example` documents keys without values. No secrets in repo (verified by inspection).
Audit trail append-only in `audit_events` (action, entity, entityId, JSON meta, actor, timestamp).

## Dependencies
`npm audit`: 0 critical after upgrading vitest to 4.1.12. Remaining moderate:
`esbuild` via `drizzle-kit` → `@esbuild-kit/*` (dev-time only, GHSA-67mh-4wv8-2f99 — dev server request
forgery; not shipped). Fix requires a drizzle-kit major downgrade — **rejected**; documented instead.
No `--force`/`--legacy-peer-deps` used anywhere.

## Known limitations
- No rate limiting on public POST endpoints beyond auth lockout (add Redis/Upstash limiter at the edge for launch).
- No CSP header yet (nonce-based CSP with Next inline bootstrap scripts needs care; planned).
- Uploads are not virus-scanned.
- Session invalidation on password change not wired (single-session-ish today).
