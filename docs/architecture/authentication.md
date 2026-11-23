# Authentication

## Stack
- **better-auth** (`src/lib/auth.ts`) with the Drizzle adapter over PostgreSQL (`user`, `session`,
  `account`, `verification` tables — Better Auth core schema) + `user_security` (this app's lockout table).
- Email + password only. No OAuth/social providers (deliberately — B2B, single tenant).
- Sessions: HTTP-only cookie `better-auth.session_token`, 7-day expiry, SameSite=Lax.
- Secrets via env (`BETTER_AUTH_SECRET`); never committed. `.env.example` documents the shape.

## Flows
- **Register** (`/[locale]/register`): better-auth signUp; client shows translated errors;
  on success → `router.push('/{locale}/account')` + `router.refresh()`.
- **Login** (`/[locale]/login`): on HTTP 423 (locked) the UI shows a dedicated translated
  "account locked" message; on 401 the generic invalid-credentials message.
- **Logout**: `SignOutButton` (client) → `authClient.signOut()` → `/` + `refresh()`.
- **Lockout** (server-side, `src/lib/security.ts`): better-auth hooks call `recordFailure()`
  on failed password checks and `resetFailures()` on success. 4 failures / 15 min ⇒ 15-minute lock
  (`locked_until`). `MAX_FAILED_ATTEMPTS = 4`. Lockout writes `auth.lockout` audit events.
- **Bootstrap admin**: `npm run bootstrap:admin` with `ADMIN_EMAIL/ADMIN_PASSWORD/ADMIN_NAME`
  (≥10 chars). Creates the user if needed, attaches `super_admin`, audits `admin.bootstrap`.

## Verification status (honest)
- Sign-up/sign-in via UI and API verified end-to-end (admin + customer).
- Lockout verified via API (4× wrong password ⇒ HTTP 423 `ACCOUNT_LOCKED`) and by
  integration test (`tests/integration/security.test.ts`) against the `industrial_shop_test` DB.
- Email verification: **not enabled** (no SMTP configured). `email_verified` exists in schema
  but nothing flips it — do not claim verified emails.
- Password reset: **not implemented** (no mailer). Documented as a launch blocker.
- Rate limiting: better-auth default attempt window + DB lockout; no Redis/distributed limiter.

## Headers / cookies
- `auth` cookies: HttpOnly, SameSite=Lax, `Secure` when `NEXT_PUBLIC_SITE_URL` starts with `https`
  (see `src/lib/cart.ts` for the same pattern applied to the cart cookie).
- Security headers set in `next.config.ts` (nosniff, DENY frame, referrer policy, permissions policy,
  strict-transport-security in production behind TLS-terminating proxy).
