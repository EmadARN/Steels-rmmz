# Security Audit — 2026-11-23
Evidence-based. Severity: 🔴 must fix before launch · 🟠 fix soon · 🟡 accepted risk (documented) · ⚪ informational.

## Authentication & session
- better-auth 1.7.27, email/password; `BETTER_AUTH_SECRET` from env (untracked `.env`). ⚪
- 4 failed sign-ins per email → 15-min lockout (`src/lib/security.ts`, window 15 min); `user_security` row; audit `auth.lockout`. Integration-tested ✅.
  - 🟠 Lockout is **per-email only** — no per-IP throttling; credential stuffing across many accounts is unbounded. Add rate limit (e.g. edge/Redis bucket) before launch.
- Password reset: single-use token, 1 h TTL, constant-time flow, generic response (no account enumeration), replay → `INVALID_TOKEN` ✅ verified by curl.
  - 🔴 **Reset links are logged, not emailed** — no mail provider. Until SMTP/API is configured, reset mail reaches only server logs; anyone with log access can hijack reset links. Do not launch account-recovery publicly before wiring a provider (and set `delivered:true` audit path).
- Change password requires current session + current password ✅.
- Session cookies: better-auth defaults (httpOnly). ⚪ SameSite/secure flags should be confirmed against the final TLS deployment.

## Authorization
- All `/admin/*` pages call `requirePermission(...)` server-side; server actions re-check (`gate.ok` else redirect) — no client-side trust. ✅
- Payment documents: download route requires `payments.verify` (or super_admin), random server-side filenames, path-prefix containment check, `Cache-Control: private, no-store`, audit `payment.doc_download`. ✅
- Invoice: owner or `orders.view`/`payments.verify`/super_admin only. ✅
- Anon access to `/admin/*` renders login (200) — no data. ✅ verified.
- 🟡 Permission model is coarse (14 permissions); fine-grained object-level checks (e.g. sales can only see own region's quotes) do not exist.

## Payments (business-critical)
- Payment proof **never** transitions a payment to `verified` automatically; only `verifyPaymentAction` under `payments.verify` does. State machine enforced (`canTransition`). ✅
- Uploads: MIME allowlist (jpeg/png/pdf), 10 MB cap, random hex stored name, stored outside web root in `uploads/private/` (git-ignored), DB row links payment.
  - 🟠 MIME type is **client-supplied** — no magic-byte sniffing. A renamed executable with `image/png` header would be stored (still not executed — storage only; but do sniff for certainty) — add `file-type` check before launch.
- 🟡 Original filename retained only in DB (`originalName` slice 200); served via fixed name — no header injection.

## Web hardening
- Headers (`next.config.ts`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/mic/geo off). ⚪
- 🔴 **No Content-Security-Policy** — add one at the CDN/edge (report-only first) once domains settle.
- 🔴 **No HSTS** — belongs at TLS terminator.
- ✅ `X-Frame-Options: DENY` + Next `server-only` on DB/guard modules reduce clickjacking and client-bundle leakage.
- ⚪ No X-XSS-Protection header (correct for modern browsers; rely on CSP).

## Input validation & injection
- zod schemas on all server actions (contact, categories, RFQ, settings allowlist). ✅
- Drizzle parameterized queries throughout; raw `sql` fragments used with bound parameters only (e.g. `count(*)::int`, `stockOnHand - stockReserved >= …`). No string-concatenated SQL found. ✅
- Honeypot on contact form (`website` field) drops bots silently without signal. ✅
- `revalidateTag("settings")` cache scopes settings correctly; no secrets in client bundles (checked: no `BETTER_AUTH_SECRET`/`DATABASE_URL` referenced outside server modules). ✅

## Data protection & privacy
- 🟡 Audit log is append-only by convention, not by DB constraint; no retention schedule.
- 🟡 No field-level encryption at rest; DB host trust is the control.
- 🟡 Dev DB contains polluted e2e rows + (encrypted-by-bcrypt) dev credentials; purge before launch.
- ⚪ `.env*` ignored by git; no secrets committed (verified `git ls-files | grep .env` → only `.env.example` with placeholders).

## Dependency advisories
- `npm audit`: 4 moderate — `drizzle-kit`→`@esbuild-kit/esm-loader`→`esbuild ≤0.24.2` (GHSA-67mh-4wv8-2f99, dev-server request interception). Dev-tooling only; not in production runtime; fix requires breaking downgrade — **not applied** (documented decision). Re-run `npm audit` each dependency bump.
- No critical/high advisories at time of writing (vitest upgraded to 4.1.12 earlier to clear criticals).

## Summary by launch gate
| Gate | Status |
|---|---|
| Authn + lockout | ✅ with per-IP gap |
| Password reset | 🟡/🔴 (log-mode mail) |
| RBAC everywhere | ✅ |
| Payment integrity | ✅ |
| Headers/CSP/HSTS | 🔴/🟠 at edge |
| Uploads | 🟠 (sniffing) |
| Secrets/repo | ✅ |
| Dependencies | 🟡 (4 moderate dev-only) |
