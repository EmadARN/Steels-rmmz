import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, firefox, webkit } from "playwright";

const base = process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000";
const engine = process.env.BROWSER_ENGINE ?? "chromium";
const engines = { chromium, firefox, webkit };
assert.ok(Object.hasOwn(engines, engine), "BROWSER_ENGINE must be chromium, firefox or webkit");
const channel = engine === "chromium" ? process.env.BROWSER_CHANNEL : undefined;
const output = `${process.env.STOREFRONT_ARTIFACTS ?? ".local/checks"}/smoke-${channel ?? engine}`;
const browser = await engines[engine].launch({ headless: true, ...(channel ? { channel } : {}) });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "en-US" });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error" && !message.text().startsWith("Failed to load resource"))
    errors.push(message.text());
});

async function visit(path) {
  const response = await page.goto(base + path, { waitUntil: "networkidle" });
  assert.equal(response.status(), 200, path);
  await page.locator("h1").waitFor();
}

async function checkProductAlignment() {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const grid of document.querySelectorAll(".store-product-grid")) {
      const rows = new Map();
      for (const card of grid.querySelectorAll(".store-card")) {
        const { top, bottom } = card.getBoundingClientRect();
        const offsets = [
          ".store-card-sku",
          ".store-card-title",
          ".store-card-price",
          ".store-card-price svg",
        ].map((selector) => card.querySelector(selector).getBoundingClientRect().top);
        offsets.push(bottom);
        const previous = rows.get(top);
        if (previous?.some((value, index) => Math.abs(value - offsets[index]) > 1)) {
          throw new Error("Misaligned product card " + card.href);
        }
        if (card.scrollWidth > card.clientWidth + 1 || card.scrollHeight > card.clientHeight + 1) {
          throw new Error("Clipped product card " + card.href);
        }
        rows.set(top, offsets);
      }
    }
  });
}

async function switchLanguage(label, expectedPath, mobile = false) {
  const nav = mobile ? page.locator("#mobile-menu") : page.locator("header");
  await Promise.all([
    page.waitForURL((url) => url.pathname === expectedPath),
    nav.getByRole("link", { name: label, exact: true }).click(),
  ]);
  await page.waitForLoadState("networkidle");
}

try {
  await mkdir(output, { recursive: true });
  await visit("/");
  assert.equal(new URL(page.url()).pathname, "/fa");
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  await switchLanguage("English", "/en");
  await visit("/");
  assert.equal(new URL(page.url()).pathname, "/en");
  console.log("PASS Persian first visit and saved English selection");
  for (const [locale, dir] of [
    ["en", "ltr"],
    ["fa", "rtl"],
    ["zh-CN", "ltr"],
  ]) {
    await visit(`/${locale}`);
    assert.equal(await page.locator("html").getAttribute("lang"), locale);
    assert.equal(await page.locator("html").getAttribute("dir"), dir);
    assert.equal(
      await page.locator("header").evaluate((element) => getComputedStyle(element).position),
      "sticky",
    );
    assert.ok((await page.locator("main a[href*='/product/']").count()) > 0, "featured products render");
    await checkProductAlignment();
    await page.screenshot({ path: `${output}/home-${locale}.png`, fullPage: true });
    console.log(`PASS desktop ${locale}, language, direction, CSS and products`);
  }

  await visit("/en/catalog?q=304&sort=name");
  await page.evaluate(() => localStorage.setItem("ib2b_theme", "dark"));
  await page.reload({ waitUntil: "networkidle" });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  assert.equal(
    await page.locator("html").evaluate((element) => getComputedStyle(element).colorScheme),
    "light",
  );
  await switchLanguage("فارسی", "/fa/catalog");
  assert.equal(
    await page.locator("html").evaluate((element) => getComputedStyle(element).colorScheme),
    "light",
  );
  assert.equal(await page.locator("header #theme-init").count(), 0);
  assert.equal(new URL(page.url()).searchParams.get("q"), "304");
  assert.equal(new URL(page.url()).searchParams.get("sort"), "name");
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  assert.equal((await context.cookies()).find((cookie) => cookie.name === "ib2b_locale")?.value, "fa");
  await visit("/");
  assert.equal(new URL(page.url()).pathname, "/fa");
  console.log("PASS changing language preserves filters and persists preference");
  await page.evaluate(() => localStorage.setItem("ib2b_theme", "light"));

  await visit("/fa/catalog?q=" + encodeURIComponent("ورق ۳۰۴ ASTM A240"));
  assert.ok(await page.locator("main a[href='/fa/product/stainless-sheet-304-1-5mm']").count());
  await visit("/zh-CN/catalog?q=" + encodeURIComponent("ASTM A312"));
  assert.ok(await page.locator("main a[href*='/zh-CN/product/stainless-pipe-']").count());
  await visit("/en/catalog?q=" + encodeURIComponent("SS-SHEET-304-15"));
  assert.equal(await page.locator("main a[href*='/en/product/']").count(), 1);
  await visit("/en/catalog?q=" + encodeURIComponent("ورق ۱٫۵"));
  assert.equal(await page.locator("main a[href*='/en/product/']").count(), 1);
  await visit("/en/catalog?category=stainless-sheets&thickness_mm=1.5&finish=2B&availability=in_stock");
  assert.deepEqual(
    await page
      .locator("main a[href*='/en/product/']")
      .evaluateAll((items) => items.map((item) => item.getAttribute("href"))),
    ["/en/product/stainless-sheet-304-1-5mm"],
  );
  console.log("PASS SKU and technical search in all three locales, including Persian digits");

  for (const value of ["1.5", "Infinity", "-1", "abc"]) await visit(`/fa/catalog?page=${value}`);
  console.log("PASS invalid catalog pagination stays available");

  await page.setViewportSize({ width: 375, height: 812 });
  await visit("/en");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await switchLanguage("中文", "/zh-CN", true);
  assert.equal(await page.locator("html").getAttribute("lang"), "zh-CN");
  await page.getByRole("button", { name: "菜单", exact: true }).click();
  await switchLanguage("فارسی", "/fa", true);
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  await page.screenshot({ path: `${output}/mobile-fa.png`, fullPage: true });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "mobile page must fit viewport",
  );
  console.log("PASS mobile menu switches Chinese and Persian without overflow");

  await page.getByRole("button", { name: "منو", exact: true }).click();
  assert.equal(
    await page.locator("#mobile-menu").evaluate((drawer) => Math.round(drawer.getBoundingClientRect().right)),
    375,
  );
  await page.locator("#mobile-menu a").first().focus();
  await page.keyboard.press("Escape");
  await page.locator("#mobile-menu").waitFor({ state: "hidden" });
  await page.waitForFunction(
    () =>
      document.querySelector('button[aria-controls="mobile-menu"]')?.getAttribute("aria-expanded") ===
      "false",
  );
  assert.equal(
    await page.getByRole("button", { name: "منو", exact: true }).getAttribute("aria-expanded"),
    "false",
  );
  assert.equal(
    await page
      .getByRole("button", { name: "منو", exact: true })
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await visit("/fa/catalog");
  await checkProductAlignment();
  assert.equal(await page.locator("main").getByText("آزمایشی", { exact: true }).count(), 0);
  await page.locator("main .store-mobile-disclosure > summary").click();
  await page.locator("#mobile-filter-grade").selectOption("304");
  await page.locator("#mobile-filter-sort").selectOption("name");
  await Promise.all([
    page.waitForURL(
      (url) => url.searchParams.get("grade") === "304" && url.searchParams.get("sort") === "name",
      { waitUntil: "networkidle" },
    ),
    page.locator("main details form button[type='submit']").click(),
  ]);
  await page.locator("main a[href*='/fa/product/']").first().waitFor();
  await page.goBack({ waitUntil: "networkidle" });
  assert.equal(new URL(page.url()).searchParams.has("grade"), false);
  await Promise.all([page.waitForURL((url) => url.searchParams.get("grade") === "304"), page.goForward()]);
  assert.equal(new URL(page.url()).searchParams.get("grade"), "304");
  console.log("PASS mobile filter disclosure, sorting, Escape focus return and browser history");

  await visit("/fa/product/stainless-sheet-304-1-5mm");
  await checkProductAlignment();
  assert.equal(await page.locator("main").getByText("آزمایشی", { exact: true }).count(), 0);
  await page.locator("form:has(input[name='productId']) button[type='submit']").click();
  await page.waitForFunction(
    () => document.querySelector("header a[href='/fa/cart'] .store-chip")?.textContent === "۱",
  );
  await visit("/fa/cart");
  await page.locator("section form:has(button)").first().waitFor();
  assert.ok((await page.locator("a[href='/fa/product/stainless-sheet-304-1-5mm']").count()) > 0);
  await page.locator("main section form").last().locator("button").click();
  await page.waitForFunction(
    () => !document.querySelector("main a[href='/fa/product/stainless-sheet-304-1-5mm']"),
  );
  console.log("PASS product can be added to the Persian cart");

  await page.setViewportSize({ width: 320, height: 720 });
  await visit(
    "/fa/catalog?q=" + encodeURIComponent("ورق " + "NF-ASTM-304-SCHEDULE45-".repeat(7) + "，不锈钢"),
  );
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "long mixed-language search must fit at 320px",
  );

  const missing = await page.goto(base + "/fa/product/does-not-exist", { waitUntil: "networkidle" });
  assert.equal(missing.status(), 404);
  await page.getByRole("link", { name: "بازگشت به خانه" }).waitFor();
  assert.equal(await page.getByRole("link", { name: "بازگشت به خانه" }).getAttribute("href"), "/fa");
  console.log("PASS missing product renders a Persian 404 and localized home link");

  for (const route of ["admin", "account"]) {
    await page.goto(`${base}/fa/${route}`, { waitUntil: "networkidle" });
    await page.waitForURL((url) => url.pathname === "/fa/login");
  }
  console.log("PASS protected pages redirect guests to the Persian login");

  assert.deepEqual(errors, [], "browser must not report runtime or hydration errors");
  console.log("BROWSER SMOKE OK");
} finally {
  await browser.close();
}
