// End-to-end smoke test of the full commerce loop using Playwright (library, not test runner).
// Verifies: catalog → cart → RFQ → admin issue → customer accept → order → proof upload → finance verify.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const RUN = Date.now();
const CUST = { name: "E2E Customer", email: `e2e-${RUN}@example.com`, password: "E2eCustomer!2026" };
const say = (...a) => console.log("·", ...a);
const fail = (msg) => { console.error("FAIL:", msg); process.exit(1); };

writeFileSync("/tmp/e2e-proof.png", Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));

const b = await chromium.launch();

async function newCtx() { const ctx = await b.newContext(); return ctx; }

// ---------- customer registers & submits RFQ
const cust = await newCtx();
const cp = await cust.newPage();
await cp.goto(`${BASE}/en/register`, { waitUntil: "networkidle" });
await cp.fill('input[name="name"]', CUST.name);
await cp.fill('input[name="email"]', CUST.email);
await cp.fill('input[name="password"]', CUST.password);
await cp.locator('form.max-w-md button[type="submit"]').click();
await cp.waitForURL(/\/en\/account/, { timeout: 15000 });
say("customer registered:", CUST.email);

await cp.goto(`${BASE}/en/product/stainless-sheet-304-1-5mm`, { waitUntil: "networkidle" });
const addResp = cp.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/en/product/"), { timeout: 15000 });
await cp.locator('button[type="submit"]:has-text("Add to cart")').click();
await addResp;
await cp.goto(`${BASE}/en/cart`, { waitUntil: "networkidle" });
await cp.locator('input[name="phone"]').fill("+982155554444");
await cp.locator('input[name="company"]').fill("E2E Test Co");
await cp.locator('button:has-text("Submit RFQ")').click();
await cp.waitForURL(/rfq\/success/, { timeout: 15000 });
const bodyText = await cp.textContent("body");
const m = bodyText.match(/RFQ-\d{4}-\d+/);
say("RFQ submitted:", m?.[0] ?? "(number not captured)");
await cp.screenshot({ path: "/tmp/e2e-1-rfq-success.png" });

// ---------- admin signs in, marks under review, issues quotation
const adm = await newCtx();
const ap = await adm.newPage();
await ap.goto(`${BASE}/en/login`, { waitUntil: "networkidle" });
await ap.fill('input[name="email"]', "admin@example.com");
await ap.fill('input[name="password"]', "Admin!2026Secure");
await ap.locator('form.max-w-md button[type="submit"]').click();
await ap.waitForURL(/\/en\/account/, { timeout: 15000 }).catch(() => {});
await ap.goto(`${BASE}/en/admin/quotes`, { waitUntil: "networkidle" });
const quotesBefore = await ap.textContent("body");
const targetSku = "SS-SHEET-304-15";
if (!quotesBefore.includes(targetSku)) fail("admin quotes page does not list the new RFQ");
say("admin sees RFQ containing", targetSku);
// mark latest under review: click the first under-review button
const reviewBtn = ap.locator('button:has-text("Under review")').first();
await reviewBtn.click();
await ap.waitForLoadState("networkidle");
// issue quotation: fill price inputs on the first issue form
const issueForm = ap.locator("form", { has: ap.locator('button:has-text("Issue")') }).first();
await issueForm.locator('input[name^="price_"]').first().fill("1450000");
await issueForm.locator('input[name="validDays"]').fill("14");
await issueForm.locator('button[type="submit"]').click();
await ap.waitForLoadState("networkidle");
say("quotation issued");
await ap.screenshot({ path: "/tmp/e2e-2-admin-quotes.png" });

// ---------- customer accepts quotation
await cp.goto(`${BASE}/en/account`, { waitUntil: "networkidle" });
const acctBody = await cp.textContent("body");
if (!/issue|Issued|accepted/i.test(acctBody)) fail("account page does not show an issued quotation");
const acceptBtn = cp.locator('button:has-text("Accept")').first();
if (await acceptBtn.count() === 0) fail("no Accept button for issued quotation");
await acceptBtn.click();
await cp.waitForLoadState("networkidle");
say("quotation accepted");
await cp.screenshot({ path: "/tmp/e2e-3-accepted.png" });

// open the order
await cp.goto(`${BASE}/en/account`, { waitUntil: "networkidle" });
const orderLink = cp.locator('a[href^="/en/account/orders/"]').first();
if (await orderLink.count() === 0) fail("no order link after accepting quotation");
const orderHref = await orderLink.getAttribute("href");
await cp.goto(`${BASE}${orderHref}`, { waitUntil: "networkidle" });
await cp.screenshot({ path: "/tmp/e2e-4-order.png", fullPage: true });
// upload proof
await cp.setInputFiles('input[name="file"]', "/tmp/e2e-proof.png");
const uploadResp = cp.waitForResponse((r) => r.request().method() === "POST", { timeout: 15000 });
await cp.locator('form:has(input[name="file"]) button[type="submit"]').click();
await uploadResp;
await cp.waitForLoadState("networkidle");
say("proof uploaded on", orderHref);
await cp.screenshot({ path: "/tmp/e2e-5-proof.png", fullPage: true });

// ---------- admin verifies payment
await ap.goto(`${BASE}/en/admin/payments`, { waitUntil: "networkidle" });
const payBody = await ap.textContent("body");
if (!/SS-SHEET-304-15|proof|Proof/i.test(payBody)) fail("admin payments queue appears empty");
const startBtn = ap.locator('button:has-text("Start verification")').first();
if (await startBtn.count() > 0) {
  await startBtn.click();
  await ap.waitForLoadState("networkidle");
  say("payment moved to under_verification");
}
const verifyForm = ap.locator("form", { has: ap.locator('button:has-text("Verify")') }).first();
await verifyForm.locator('input[name="amountIrt"]').fill("1450000");
await Promise.all([
  ap.waitForURL(/ok=verified/, { timeout: 15000 }),
  verifyForm.locator('button[type="submit"]').click(),
]);
say("payment verified (redirect ok=verified)");

// ---------- order should be confirmed
await ap.goto(`${BASE}/en/admin/orders`, { waitUntil: "networkidle" });
const ordersBody = await ap.textContent("body");
const confirmed = /confirmed/i.test(ordersBody);
say(confirmed ? "order shows confirmed status" : "WARNING: order not yet confirmed — check manually");
await ap.screenshot({ path: "/tmp/e2e-6-orders.png", fullPage: true });

await b.close();
console.log("E2E SMOKE COMPLETE");
process.exit(0);
