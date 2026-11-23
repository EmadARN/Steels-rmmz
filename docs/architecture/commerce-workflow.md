# Commerce workflow — RFQ → quotation → proforma → verified payment → order

## Why this model
No online payment gateway. The customer never pays on the site; they transfer against a proforma
(پیش‌فاکتور) and upload the receipt. **Finance** verifies the receipt; only then does the order advance.

## Entities and state machines (single source of truth: `src/lib/states.ts`)

### RFQ (`rfqs`, `rfq_items`)
```
draft → submitted → under_review → issued → accepted | rejected | expired | cancelled
```
- `submit`: server action from `/cart` (must own the items; totals computed server-side from DB prices; IRR minor = rial).
- `under_review` / `issue`: admin only (`orders.view` for under review, quotation issue as designed in `admin/quotes`).
- `issue`: sales enters per-line IRR prices; server recomputes `line_total_minor`, `total_minor`, sets `valid_until = now() + valid_days` (1–90).
  Legal only from `submitted|under_review` (enforced by `canTransition(RFQ_TRANSITIONS, …, "issued")`).

### Order (`orders`, `order_items`)
Created on customer accept of an issued quotation (ownership + `status="issued"` + `valid_until` not past):
`ORD-YYYY-NNNNN`, status `awaiting_payment`, totals copied from RFQ, stock is soft-reserved via the payment verification path.
```
(creation) awaiting_payment → confirmed → processing → ready_for_shipment → shipped → delivered
any (pre-ship) → cancelled
```
`confirmed` is set automatically when a payment becomes `verified` and the order is in `awaiting_payment` (guarded by `canTransition(ORDER_TRANSITIONS, …, "confirmed")`).

### Payment (`payments`, `payment_documents`)
Created with the order: `awaiting_transfer`, `amount_minor = rfq.total_minor`.
```
not_requested → awaiting_transfer → proof_submitted → under_verification → verified | partially_paid | rejected
partially_paid → under_verification (re-check after top-up) | verified | rejected
rejected → awaiting_transfer (customer may re-upload)
verified → refunded
```
- **Proof upload** (customer, order detail page): validates jpg/jpeg/png/pdf ≤ 10 MB server-side; random stored name in
  `uploads/private/` (outside public dir, served only via the audited admin route); inserts `payment_documents`; moves
  payment `awaiting_transfer|rejected → proof_submitted` **only** — never to `verified`.
- **Start verification** (`payments.verify`): `proof_submitted → under_verification`.
- **Verify** (`payments.verify`): full amount (≥ expected) ⇒ `verified` + order `awaiting_payment→confirmed` (if legal);
  partial amount ⇒ `partially_paid`. Writes audit event `payment.verified` / `payment.partially_paid`.
- **Reject** (`payments.verify`): note required; sets `rejected`; customer may re-upload.
- **Proof download** (`payments.verify`): path-containment-checked, `no-store`, audit `payment.doc_download`.

## Money
Integer minor units everywhere (`bigint`/`number`); never float math on totals. `lineTotal()` uses milli-quantity integers.
IRR minor = 1 rial (see `src/lib/money.ts`). Display via `formatMinor()`.

## Concurrency & integrity
- All state changes inside `db.transaction`.
- Server-side totals always recomputed; browser totals never trusted.
- Audit events for every sensitive transition (`src/lib/audit.ts`).
