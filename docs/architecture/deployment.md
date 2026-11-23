# Deployment

## Build & run
```
cp .env.example .env   # fill DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, NEXT_PUBLIC_SITE_URL
npm ci
npm run db:migrate
npm run db:seed        # first deploy only
npm run build
npm run start          # next start -p 3000, bind 0.0.0.0
```
Prereqs: Node ≥ 20.19, PostgreSQL ≥ 15 reachable from the app, ~512 MB RAM minimum.

## Environment
See README table. `NEXT_PUBLIC_SITE_URL` must be the public **https** origin — it drives canonical/hreflang
generation, the cart cookie `Secure` flag, and sitemap/robots URLs. Set `BETTER_AUTH_URL` to the same origin.

## Process management
Node process behind nginx/Caddy/ALB. Minimal nginx sketch:
```
location / { proxy_pass http://127.0.0.1:3000; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto $scheme; }
add_header Strict-Transport-Security "max-age=63072000; includeSubDomains" always;  # at proxy, after TLS works
client_max_body_size 12m;   # match 10 MB proof limit + overhead
```
Run with systemd or a container; one instance per sandbox fine (no sticky sessions needed; cart is cookie-based,
sessions in PG).

## Uploads
`uploads/private/` must be a writable, backed-up directory **outside the public web root**; permissions 750.
Proof files are served only through the audited admin route. Back them up with the DB.

## Database
Migrations are forward-only (`drizzle-kit migrate`). Take a snapshot before each deploy.
Seed is idempotent; re-running never duplicates FAQs/settings/products.

## Observability
- Structured logs on stdout; audit trail in `audit_events` (`select * from audit_events order by created_at desc`).
- No APM wired. Add OpenTelemetry exporter at the proxy or in `next.config.ts` later.

## Rollback
`git` tag per release → redeploy previous tag → DB migrations are additive so old app keeps working.
Static assets are fingerprinted by the build.

## Pre-flight checklist (production)
1. `npm run build` green; 2. `npm run lint && npm run typecheck` green; 3. `npm test` green;
4. e2e-smoke green against staging; 5. bank/contact/company settings entered in `/admin/settings`;
6. demo products replaced/marked; 7. Search Console property + sitemap submission; 8. HSTS at proxy; 9. backups verified.
