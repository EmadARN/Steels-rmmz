# Authorization model (RBAC)

## Permissions (seeded, `src/db/seed.ts`)

`dashboard.view` · `products.view` · `products.manage` · `orders.view` · `orders.manage` ·
`quotes.issue` · `payments.verify` · `users.manage` · `users.unlock` · `cms.manage` ·
`seo.manage` · `settings.manage` · `audit.view`

## Roles → permissions

| Role | Permissions |
|---|---|
| `super_admin` | all of the above |
| `admin` | all of the above |
| `sales` | dashboard.view, products.view, orders.view, orders.manage, quotes.issue |
| `finance` | dashboard.view, orders.view, payments.verify |
| `content_editor` | dashboard.view, products.view, cms.manage |
| `seo_manager` | dashboard.view, products.view, seo.manage |
| `warehouse` | dashboard.view, products.view, orders.view |
| `customer` | — |

## Enforcement points

- `src/lib/guard.ts`: `getSession()`, `getPermissionKeys(userId)` (single join across
  `user_roles → role_permissions → permissions`), `requirePermission(perm)` for server actions.
- `/[locale]/admin/layout.tsx`: redirects unauthenticated users to `/[locale]/login`;
  filters the nav by the same permission keys (UX only — never the sole check).
- Admin server actions (`src/lib/actions/admin.ts`):
  products publish/create → `products.manage`; order status → `orders.manage`;
  mark RFQ under review → `orders.manage`; issue quotation → `quotes.issue`;
  payment verify/reject/under-verification + proof download → `payments.verify`;
  user unlock → `users.unlock`; settings update → `settings.manage`.
- `/[locale]/admin/payments/[id]/doc/[docId]/route.ts`: `payments.verify` required,
  path-containment check, `Cache-Control: no-store`, audit `payment.doc_download`.
- SEO admin module → `seo.manage` (or `settings.manage`).
- Settings updates limited to allow-listed keys (`company.*`, `contact.*`, `bank.*`).

## Bootstrap & lockout

- First admin: `ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run bootstrap:admin` — creates the user if
  absent, attaches `super_admin`, audits `admin.bootstrap`. Never committed.
- Lockout: 4 consecutive failed sign-ins in 15 minutes ⇒ `user_security.locked_until = now()+15min`,
  audit `auth.lockout`. Successful login resets the counter (`resetFailures`).
  Admin unlock clears the counter and `locked_until`, audit `auth.unlock`.
  Note: `user` deletion cascades `user_security`.

## Known limitations
- `users.manage` (role editing UI) is seeded but no self-service role editor exists yet — roles are granted via SQL/seed; unlock IS implemented.
- No per-branch (multi-warehouse) permission scoping.
