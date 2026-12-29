// Read-only smoke test for a local storefront with no public products.
import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = new URL(process.env.BASE_URL);
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
try {
  for (const locale of ["fa", "en", "zh-CN"]) {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(6000);
    const visit = (path) => page.goto(new URL("/" + locale + path, base).href, { waitUntil: "networkidle" });
    await visit("");
    assert.equal(await page.locator(".store-card").count(), 0);
    assert.equal(await page.locator(".editorial-actions a[href^='tel:']").count(), 1);
    for (const [width, height] of [
      [1366, 768],
      [320, 568],
      [375, 667],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      assert.ok(
        await page.evaluate(
          () =>
            document.querySelector(".material-options").getBoundingClientRect().bottom <= innerHeight &&
            document.documentElement.scrollWidth <= innerWidth,
        ),
        locale + " hero " + width,
      );
    }
    const button = page.locator(".material-options button").nth(1);
    await button.click();
    const choice = (await button.innerText()).trim();
    await page.locator(".material-open").click();
    await page.waitForURL("**/custom-order?family=sheet#rfq-heading");
    assert.equal(await page.locator("input[name=material]").inputValue(), choice);
    await page.waitForFunction(() => {
      const y = document.getElementById("rfq-heading").getBoundingClientRect().top;
      return y >= document.querySelector("header").getBoundingClientRect().bottom && y < innerHeight;
    });
    await visit("/catalog?q=not-in-stock-qa");
    await page.locator(".store-empty a[href^='tel:']").waitFor();
    await page.locator(".store-empty a[href*='custom-order']").click();
    await page.waitForURL("**/custom-order#rfq-heading");
    assert.equal(await page.locator("input[name=material]").inputValue(), "");
    await visit("/custom-order?family=constructor");
    assert.equal(await page.locator("input[name=material]").inputValue(), "");
    console.log("PASS", locale, "empty catalog, call, product family prefill, quote path");
    await page.close();
  }
} finally {
  await browser.close();
}
