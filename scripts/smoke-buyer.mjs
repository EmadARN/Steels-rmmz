import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = new URL(process.env.BASE_URL);
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const output = ".local/checks/buyer";
await mkdir(output, { recursive: true });
try {
  for (const [locale, width] of [
    ["fa", 375],
    ["en", 320],
    ["zh-CN", 768],
    ["fa", 1440],
    ["fa", 1920],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 812 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(8000);
    const visit = async (path) => {
      await page.goto(new URL("/" + locale + path, base).href, { waitUntil: "networkidle" });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    };
    const capture = (name) => page.screenshot({ path: output + "/" + name + width + ".png" });
    const checkCards = async () => {
      const cards = page.locator(".store-product-grid .store-card");
      assert.ok((await cards.count()) > 1);
      assert.ok(
        await cards.evaluateAll((nodes) =>
          nodes.every((card) => {
            const rect = (selector) => card.querySelector(selector).getBoundingClientRect();
            const specs = rect(".card-specs");
            const price = rect(".store-card-price > span");
            const action = rect(".card-action");
            return (
              specs.top >= rect(".store-card-title").bottom - 1 &&
              price.top >= specs.bottom - 1 &&
              action.top >= price.bottom - 1 &&
              action.bottom <= card.getBoundingClientRect().bottom + 1 &&
              card.scrollWidth <= card.clientWidth
            );
          }),
        ),
        "Card overlap at " + width,
      );
    };
    await visit("");
    const positions = await page
      .locator(".buyer-benefits li")
      .evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().left)));
    assert.equal(new Set(positions).size, width >= 1024 ? 4 : 2);
    await checkCards();
    if (width === 1440) {
      for (const [name, selector] of [
        ["benefits", ".buyer-benefits"],
        ["cards", ".store-product-grid"],
      ]) {
        await page
          .locator(selector)
          .first()
          .screenshot({ path: output + "/" + name + ".png" });
      }
    }
    await visit("/catalog");
    await checkCards();
    await capture("catalog");
    if (width < 1024) {
      assert.ok(await page.locator(".category-strip").evaluate((el) => el.clientHeight < 75));
      assert.ok(
        await page
          .locator(".store-card-media")
          .first()
          .evaluate((el) => el.getBoundingClientRect().bottom < innerHeight),
      );
    }
    const checkboxes = page.locator(".compare-select");
    assert.ok((await checkboxes.count()) >= 2);
    await checkboxes.first().click();
    await checkboxes.nth(1).click();
    await page.locator(".compare-bar .store-button").click();
    const dialog = page.locator(".compare-dialog");
    await dialog.waitFor();
    assert.equal(await dialog.locator("thead th").count(), 2);
    assert.ok((await dialog.locator("tbody tr").count()) > 2);
    assert.ok(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth));
    await capture("compare");
    const total = await dialog.locator("tbody tr").count();
    const different = await dialog
      .locator("tbody tr")
      .evaluateAll((rows) => rows.filter((row) => row.cells[1].innerText !== row.cells[2].innerText).length);
    await dialog.locator("input").check();
    assert.equal(await dialog.locator("tbody tr").count(), different);
    await dialog.locator("input").uncheck();
    assert.equal(await dialog.locator("tbody tr").count(), total);
    await dialog.locator("tfoot a").last().scrollIntoViewIfNeeded();
    assert.ok(
      await dialog
        .locator("tfoot a")
        .last()
        .evaluate((a) => a.getBoundingClientRect().bottom <= innerHeight),
    );
    await page.keyboard.press("Escape");
    await page.locator(".compare-picks button").first().click();
    assert.equal(await page.locator(".compare-select[aria-pressed=true]").count(), 1);
    await page.locator(".compare-bar .store-icon").click();
    assert.equal(await page.locator(".compare-select[aria-pressed=true]").count(), 0);
    await visit("/product/stainless-sheet-304-1-5mm");
    await capture("product");
    if (width < 1024) {
      if (await page.locator(".mobile-quote").isVisible()) {
        await page.locator(".mobile-quote a[href^='#']").click();
      }
      await page.locator(".mobile-quote").waitFor({ state: "hidden" });
      await page.waitForFunction(() => {
        const box = document.getElementById("qty").getBoundingClientRect();
        return box.top > 0 && box.bottom < innerHeight;
      });
    }
    await visit("/custom-order#rfq-heading");
    const next = page.locator("main button[type=submit]");
    await next.click();
    assert.ok(await page.locator("[name=material]:invalid").count());
    for (const [field, value] of Object.entries({
      material: "Sheet",
      grade: "304",
      dimensions: "2 mm",
      quantity: "10",
    })) {
      await page.locator("main [name=" + field + "]").fill(value);
    }
    await next.click();
    await page.locator("main input[name=name]").fill("Test Buyer");
    await page.locator("main input[name=email]").fill("test@example.com");
    await page.locator("main input[name=phone]").fill("02112345678");
    await next.click();
    await page.locator(".quote-review").waitFor();
    await capture("review");
    await page.locator(".quote-form .store-link").click();
    assert.equal(await page.locator("main [name=grade]").inputValue(), "304");
    await next.click();
    assert.equal(await page.locator("main input[name=email]").inputValue(), "test@example.com");
    assert.deepEqual(errors, []);
    console.log("PASS", locale, width, "comparison, quote link and review edits");
    await page.close();
  }
} finally {
  await browser.close();
}
