# Missing / Incomplete Features (honest list)
As of 2026-11-23, after the audit-fix cycle. Ordered by launch impact. Nothing here is hidden behind a "done" claim.

## Launch blockers (business must provide / decide)
1. **Verified company data** — every product is `demo: true`; prices, stock, standards, certificates, bank account, contact channels, legal entity name are neutral placeholders. Requires real catalog + legal/finance sign-off.
2. **Transactional email** — no SMTP/API provider wired. Password-reset and any future RFQ/order notifications are **logged server-side only** (audit action `mail.password_reset_link` with `delivered: false`). Reset flow is technically complete but produces no email in any environment.
3. **Production secrets & super-admin** — `.env` is untracked (good) but `BETTER_AUTH_SECRET`/`DATABASE_URL` in dev are throwaway; the dev super-admin `admin@example.com` / `Admin!2026Secure` exists in the dev DB and must be rotated or deleted before launch; never ship with these credentials.
4. **Domain/DNS/TLS + HSTS + CSP** — security headers are app-level only; the site needs TLS termination; CSP can then be added/tightened.
5. **Dev-DB pollution** — `industrial_shop` contains e2e artifacts (order ORD-2026-00003, contact_requests #1, RFQ rows). Purge or rebuild before launch; the `_test` DB is also migrated and used by integration tests.

## Product gaps (real, acknowledged)
6. **No online payment** — by design (manual bank transfer). If the business later wants gateway/PSP integration, that is new scope with its own compliance work.
7. **No customer-facing document for order proforma PDF export** — the invoice page prints via browser; no server-side PDF rendering, no emailed proforma.
8. **RFQ → multi-line invoice relies on `order.rfqId → rfqs → rfqItems`** — orders have no own line items; anything changing that join must migrate both schema and invoice.
9. **Contact requests have no notification** — they land in `/admin/contacts` (triaged) but nobody is emailed/SMS'd; unattended inbox risk.
10. **Account deletion / GDPR erasure** — no self-service deletion; no data-retention policy implemented.
11. **Bulk admin operations / CSV import-export** — products/customers are per-row forms only.
12. **Observability** — no Sentry/APM/log shipping; server errors go to stdout + `audit_events` (audit is business events, not an error tracker). `global-error.tsx` swallows the error object (by design, no leak to client), so stack traces are not persisted anywhere queryable.
13. **Rate limiting beyond auth lockout** — no per-IP throttling on RFQ submit, contact form, or sign-in (lockout is per-email only; an attacker can enumerate/slow-grind with many emails).
14. **E2E regression suite** — Playwright loop scripts were used ad hoc during development and were not committed as a repeatable suite; regressions in the commerce loop are caught only manually today.
15. **Search** — catalog search is SQL `ilike` over a seeded demo set; no typo tolerance, ranking, or Persian-normalization; will not scale to a large catalog without a real search layer.
16. **Image pipeline** — product images are local demo assets rendered with `next/image`; no CDN, no responsive art direction audit beyond visual check.
17. **i18n coverage outside dictionaries** — marketing/CMS pages seeded (`cms_pages`, `faqs` tables exist and admin can edit) but completeness of long-form Persian content is not reviewed by a native speaker.
18. **Accessibility** — skip link, labels, RTL, and `aria-*` attributes exist in admin; no automated axe scan, no screen-reader pass, color-contrast unverified.
19. **`order_items`-style normalization** — n/a (see #8); stock reservation exists but **no decrement on fulfillment and no release on cancellation beyond current logic** — inventory workflow is minimal and untested under concurrency.
20. **Audit log is append-only by convention only** — no DB-level immutability, no retention/rotation job.

## Explicitly not missing (checked this cycle)
- Reset-password token flow, replay protection (consumed token → `INVALID_TOKEN`), generic no-enumeration responses — **implemented & verified**.
- 200-line file rule — **holds**.
- Dict parity — **exact (224/224/224)**.
