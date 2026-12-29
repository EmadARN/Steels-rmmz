import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import pg from "pg";

const base = new URL(process.env.BASE_URL ?? "http://localhost:3000");
const database = new URL(process.env.DATABASE_URL);
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const { ADMIN_EMAIL: adminEmail, ADMIN_PASSWORD: adminPassword, BROWSER_CHANNEL: channel } = process.env;
assert.ok(
  localHosts.has(base.hostname) &&
    localHosts.has(database.hostname) &&
    /_(test|e2e)$/.test(database.pathname),
  "Commerce smoke writes fixtures and requires a local test app and test database.",
);
assert.ok(adminEmail && adminPassword, "Provide the credentials for a test administrator.");
const artifacts = `${process.env.STOREFRONT_ARTIFACTS ?? ".local/checks/storefront"}/e2e`;
const axeSource =
  process.env.STOREFRONT_AXE === "1"
    ? createRequire(import.meta.url).resolve("axe-core/axe.min.js")
    : undefined;
const product = "stainless-sheet-304-1-5mm";
const customer = {
  name: "Storefront browser QA",
  email: `qa-${randomUUID()}@example.com`,
  password: `${randomUUID()}!Qa`,
};
const proof = {
  name: "test-payment-proof.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
};
const db = new pg.Pool({ connectionString: database.href });
const browser = await chromium.launch(channel ? { channel } : {});
const pageErrors = [];

async function newPage() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: "light",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  return page;
}

async function visit(page, route) {
  const response = await page.goto(new URL(route, base).href, {
    waitUntil: "networkidle",
  });
  assert.equal(response.status(), 200, route);
  await page.locator("main h1").waitFor();
}

async function signIn(page, email, password, locale = "en") {
  await visit(page, `/${locale}/login`);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await Promise.all([
    page.waitForURL(`**/${locale}/account`),
    page.locator('main form button[type="submit"]').click(),
  ]);
}

async function screenshot(page, label) {
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    `${label} does not overflow`,
  );
  await page.screenshot({
    path: `${artifacts}/${label}.png`,
    animations: "disabled",
  });
  if (axeSource) {
    await page.addScriptTag({ path: axeSource });
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run({
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      });
      return result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }));
    });
    assert.deepEqual(violations, [], `Axe accessibility scan of ${label}`);
  }
}

try {
  await mkdir(artifacts, { recursive: true });
  const client = await newPage();
  await visit(client, "/en/register");
  await client.locator('input[name="name"]').fill(customer.name);
  await client.locator('input[name="email"]').fill(customer.email);
  await client.locator('input[name="password"]').fill(customer.password);
  await Promise.all([
    client.waitForURL("**/en/account"),
    client.getByRole("button", { name: "Create account", exact: true }).click(),
  ]);
  await client.goto(new URL("/en/admin/quotes", base).href);
  await client.getByText("You do not have permission to view this page.", { exact: true }).waitFor();
  assert.equal(await client.locator("#admin-workspace article").count(), 0);
  console.log("PASS registration, session and customer isolation");

  await visit(client, `/en/product/${product}`);
  await client.locator('input[name="qty"]').fill("2");
  await client.getByRole("button", { name: "Add to cart", exact: true }).click();
  await client.waitForFunction(
    () => document.querySelector("header a[href='/en/cart'] .store-chip")?.textContent === "1",
  );
  const isolated = await newPage();
  await visit(isolated, "/en/cart");
  await isolated.getByRole("heading", { name: "Your cart is empty." }).waitFor();
  await isolated.close();
  await visit(client, "/en/cart");
  await client.locator('section input[name="qty"]').fill("2.5");
  await client.getByRole("button", { name: "Save", exact: true }).click();
  await client.waitForFunction(
    () => document.querySelector('section input[name="qty"]')?.defaultValue === "2.5",
  );
  await client.locator('textarea[name="note"]').fill("A240");
  await Promise.all([
    client.waitForURL("**/fa/cart"),
    client.locator("header").getByRole("link", { name: "فارسی", exact: true }).click(),
  ]);
  assert.equal(await client.locator("html").getAttribute("dir"), "rtl");
  assert.equal(await client.locator('section input[name="qty"]').inputValue(), "2.5");
  assert.equal(await client.locator('input[name="email"]').inputValue(), customer.email);
  await client.waitForFunction(() => document.querySelector('textarea[name="note"]')?.value === "A240");
  await screenshot(client, "fa-desktop-rfq-cart");
  await visit(client, "/en/cart");
  await client.locator('input[name="phone"]').fill("+982155554444");
  await client.locator('input[name="company"]').fill("Storefront QA");
  await client.locator('textarea[name="note"]').fill("Browser QA · ASTM A240 · 1.5 mm");
  await client.locator('input[name="name"]').fill("  ");
  await client.getByRole("button", { name: "Submit RFQ", exact: true }).click();
  await client.locator('input[name="name"][aria-invalid="true"]').waitFor();
  assert.equal(await client.locator('textarea[name="note"]').inputValue(), "Browser QA · ASTM A240 · 1.5 mm");
  assert.equal(await client.locator('input[name="phone"]').inputValue(), "+982155554444");
  await client.locator('input[name="name"]').fill(customer.name);
  const submissionKey = await client.locator('input[name="requestKey"]').inputValue();
  const submissions = [];
  await client.route("**/en/cart", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const responses = await Promise.all([route.fetch({ maxRedirects: 0 }), route.fetch({ maxRedirects: 0 })]);
    submissions.push(...responses.map((response) => response.headers()["x-action-redirect"]));
    await route.fulfill({ response: responses[0] });
  });
  await Promise.all([
    client.waitForURL("**/en/rfq/success?*"),
    client.getByRole("button", { name: "Submit RFQ", exact: true }).click(),
  ]);
  await client.unroute("**/en/cart");
  const number = new URL(client.url()).searchParams.get("n");
  assert.match(number, /^RFQ-\d{4}-\d+$/);
  assert.equal(submissions.length, 2);
  assert.ok(submissions[0]?.includes(number));
  assert.equal(submissions[0], submissions[1], "Both submissions return the same receipt");
  const {
    rows: [repeat],
  } = await db.query("select count(*)::int as count from rfqs where submission_key = $1", [submissionKey]);
  assert.equal(repeat.count, 1);
  const unsigned = await client.context().newPage();
  await unsigned.goto(new URL(`/en/rfq/success?n=${number}`, base).href);
  await unsigned.waitForURL("**/en/cart");
  await unsigned.close();
  const {
    rows: [request],
  } = await db.query(
    'select r.id, r.status, i.sku_snapshot, i.quantity from rfqs r join rfq_items i on i.rfq_id=r.id join "user" u on u.id=r.user_id where r.number=$1 and u.email=$2',
    [number, customer.email],
  );
  assert.equal(request.status, "submitted");
  assert.equal(request.sku_snapshot, "SS-SHEET-304-15");
  assert.equal(Number(request.quantity), 2.5);
  await screenshot(client, "en-rfq-success");
  console.log(
    "PASS cart quantity, locale and session persistence, RFQ validation, duplicate prevention, signed receipt and database item",
  );

  const admin = await newPage();
  await signIn(admin, adminEmail, adminPassword);
  await visit(admin, "/en/admin/quotes");
  await admin.getByRole("button", { name: "Toggle color theme" }).click();
  assert.equal(await admin.locator("#admin-workspace").getAttribute("data-theme"), "dark");
  assert.equal(
    await admin.locator("html").evaluate((element) => getComputedStyle(element).colorScheme),
    "light",
  );
  await admin.getByRole("button", { name: "Toggle color theme" }).click();
  const quote = admin.locator("article").filter({ hasText: number });
  assert.equal(await quote.count(), 1);
  await quote.getByRole("button", { name: "Mark under review", exact: true }).click();
  const issue = quote.locator("form").filter({
    has: admin.getByRole("button", { name: "Issue quotation", exact: true }),
  });
  await issue.locator('input[name^="price_"]').fill("1450000");
  await issue.locator('input[name="validDays"]').fill("14");
  await issue.getByRole("button", { name: "Issue quotation", exact: true }).click();
  await quote.getByText("Issued", { exact: true }).waitFor();

  await visit(client, "/en/account");
  const customerQuote = client.locator("li").filter({ hasText: number });
  const acceptResponses = [];
  await client.route("**/en/account", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const responses = await Promise.all([route.fetch({ maxRedirects: 0 }), route.fetch({ maxRedirects: 0 })]);
    acceptResponses.push(...responses.map((response) => response.headers()["x-action-redirect"] ?? ""));
    const success = responses.find((response) =>
      response.headers()["x-action-redirect"]?.includes("ok=accepted"),
    );
    await route.fulfill({ response: success ?? responses[0] });
  });
  await Promise.all([
    client.waitForURL("**/en/account?ok=accepted"),
    customerQuote.getByRole("button", { name: "Accept quotation", exact: true }).click(),
  ]);
  await client.unroute("**/en/account");
  assert.equal(acceptResponses.filter((value) => value.includes("ok=accepted")).length, 1);
  const { rows: orders } = await db.query(
    "select id, number, status, total_minor from orders where rfq_id=$1",
    [request.id],
  );
  assert.equal(orders.length, 1, "Concurrent acceptance must create a single order");
  const [order] = orders;
  assert.equal(order.status, "awaiting_payment");
  assert.equal(Number(order.total_minor), 3625000);
  console.log("PASS authorized quote issuance, acceptance and order total");

  await visit(client, "/en/custom-order");
  for (const [field, value] of Object.entries({
    material: "Bar",
    grade: "304",
    dimensions: "12 mm × 3000 mm",
    quantity: "3",
  }))
    await client.locator(`main input[name="${field}"]`).fill(value);
  await client.locator("main select[name=unit]").selectOption("piece");
  await client.locator("main button[type=submit]").click();
  await client.locator("main input[name=phone]").fill("+982155554444");
  await client.locator("main button[type=submit]").click();
  await client.locator(".quote-review").waitFor();
  await client.locator("main button[type=submit]").click();
  await client.waitForURL("**/en/rfq/success?*");
  const customNumber = new URL(client.url()).searchParams.get("n");
  assert.ok(customNumber);
  await visit(admin, "/en/admin/quotes");
  const custom = admin.locator("article").filter({ hasText: customNumber });
  await custom.getByText("Bar · 304 · 12 mm × 3000 mm").waitFor();
  await custom.getByRole("button", { name: "Mark under review", exact: true }).click();
  await custom.locator('input[name^="price_"]').fill("100000");
  await custom.getByRole("button", { name: "Issue quotation", exact: true }).click();
  await custom.getByText("Issued", { exact: true }).waitFor();
  await visit(client, "/en/account");
  await client
    .locator("li")
    .filter({ hasText: customNumber })
    .getByRole("button", { name: "Accept quotation" })
    .click();
  await client.waitForURL("**/en/account?ok=accepted");
  const customOrders = await db.query(
    "select o.total_minor, i.product_id, i.sku_snapshot from orders o join rfqs r on r.id=o.rfq_id join rfq_items i on i.rfq_id=r.id where r.number=$1",
    [customNumber],
  );
  assert.deepEqual(customOrders.rows, [
    { total_minor: "300000", product_id: null, sku_snapshot: "CUSTOM:STEEL" },
  ]);
  console.log("PASS custom specifications, sales review, quotation and acceptance without catalog inventory");

  for (const [locale, dir] of [
    ["en", "ltr"],
    ["fa", "rtl"],
    ["zh-CN", "ltr"],
  ]) {
    await client.setViewportSize(
      locale === "en" ? { width: 1440, height: 900 } : { width: 390, height: 844 },
    );
    await visit(client, `/${locale}/account`);
    await screenshot(client, `${locale}-account`);
    await visit(client, `/${locale}/account/settings`);
    await screenshot(client, `${locale}-account-settings`);
    await visit(client, `/${locale}/account/orders/${order.id}`);
    assert.equal(await client.locator("html").getAttribute("dir"), dir);
    assert.equal(await client.locator("main h1").textContent(), order.number);
    await screenshot(client, `${locale}-order`);
    await visit(client, `/${locale}/account/orders/${order.id}/invoice`);
    await screenshot(client, `${locale}-proforma`);
  }

  await visit(client, `/en/account/orders/${order.id}`);
  await client.locator('input[name="file"]').setInputFiles(proof);
  await Promise.all([
    client.waitForURL("**?ok=proof"),
    client
      .locator('form:has(input[name="file"])')
      .getByRole("button", { name: "Upload payment proof" })
      .click(),
  ]);
  const {
    rows: [payment],
  } = await db.query(
    "select p.id, p.status, d.id as document_id from payments p join payment_documents d on d.payment_id=p.id where p.order_id=$1",
    [order.id],
  );
  assert.equal(payment.status, "proof_submitted");
  const documentPath = `/en/admin/payments/${payment.id}/doc/${payment.document_id}`;
  assert.equal((await client.request.get(new URL(documentPath, base).href)).status(), 403);
  assert.equal((await admin.request.get(new URL(documentPath, base).href)).status(), 200);
  await visit(admin, "/en/admin/payments");
  const queueItem = admin.locator("article").filter({ hasText: order.number });
  await queueItem.getByRole("button", { name: "Start verification", exact: true }).click();
  const finance = queueItem.locator('form:has(input[name="amountIrt"])');
  await finance.locator('input[name="amountIrt"]').fill(String(order.total_minor));
  await Promise.all([
    admin.waitForURL("**?ok=verified"),
    finance.getByRole("button", { name: "Verify payment", exact: true }).click(),
  ]);
  const {
    rows: [state],
  } = await db.query(
    "select o.status as order_status, p.status as payment_status from orders o join payments p on p.order_id=o.id where o.id=$1",
    [order.id],
  );
  assert.deepEqual(state, {
    order_status: "confirmed",
    payment_status: "verified",
  });
  await visit(admin, "/en/admin/orders");
  await admin.getByRole("row").filter({ hasText: order.number }).waitFor();
  console.log("PASS proof submission, protected download, finance verification and confirmed order");

  await visit(client, "/en/contact");
  const message = `Storefront QA contact ${randomUUID()}`;
  await client.locator('input[name="name"]').fill(customer.name);
  await client.locator('input[name="email"]').fill(customer.email);
  await client.locator('textarea[name="message"]').fill(message);
  await Promise.all([
    client.locator("#contact-form [role=status]").waitFor(),
    client.locator('main form button[type="submit"]').click(),
  ]);
  await visit(admin, "/en/admin/contacts");
  await admin.getByText(message, { exact: true }).waitFor();
  console.log("PASS contact request and admin inbox");

  const newPassword = `${randomUUID()}!Qa`;
  await visit(client, "/en/account/settings");
  await client.locator('input[name="current"]').fill(customer.password);
  await client.locator('input[name="new"]').fill(newPassword);
  await client.locator("main form button[type=submit]").click();
  await client.getByRole("status").filter({ hasText: "Password changed." }).waitFor();
  await visit(client, "/fa/account");
  await client.context().clearCookies({ name: "ib2b_locale" });
  await Promise.all([
    client.waitForURL("**/fa"),
    client.getByRole("button", { name: "خروج", exact: true }).click(),
  ]);
  await signIn(client, customer.email, newPassword, "fa");
  console.log("PASS account password change and Persian sign-out and sign-in");

  const guest = await newPage();
  const guestEmail = `guest-${randomUUID()}@example.com`;
  await visit(guest, `/en/product/${product}`);
  await guest.getByRole("button", { name: "Add to cart", exact: true }).click();
  await guest.getByText("Added to your quotation request.", { exact: true }).waitFor();
  await visit(guest, "/en/cart");
  await guest.locator('input[name="name"]').fill("Guest Storefront QA");
  await guest.locator('input[name="email"]').fill(guestEmail);
  await guest.locator('input[name="phone"]').fill("+982155554444");
  await Promise.all([
    guest.waitForURL("**/en/rfq/success?*"),
    guest.getByRole("button", { name: "Submit RFQ", exact: true }).click(),
  ]);
  const guestNumber = new URL(guest.url()).searchParams.get("n");
  const {
    rows: [guestRequest],
  } = await db.query("select user_id, guest_email from rfqs where number = $1", [guestNumber]);
  assert.deepEqual(guestRequest, { user_id: null, guest_email: guestEmail });
  await visit(admin, "/en/admin/quotes");
  await admin.getByText(guestNumber, { exact: true }).waitFor();
  console.log("PASS guest RFQ and visibility in the admin queue");

  assert.deepEqual(pageErrors, []);
  console.log("COMMERCE E2E OK");
} finally {
  await browser.close();
  await db.end();
}
