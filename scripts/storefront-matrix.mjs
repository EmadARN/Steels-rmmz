import { chromium } from "playwright";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const output = ".local/checks/matrix";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const errors = new Set();
let count = 0;
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.on("pageerror", (e) => errors.add(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.add(msg.text().slice(0, 120));
  });
  page.on("response", (response) => {
    if (response.status() >= 400) errors.add(response.status() + " " + response.url().split("?")[0]);
  });
  page.on("requestfailed", (request) => {
    if (!request.failure()?.errorText.includes("ABORTED")) errors.add(request.url().split("?")[0]);
  });
  for (const locale of ["fa", "en", "zh-CN"]) {
    for (const path of [
      "",
      "catalog",
      "about",
      "contact",
      "custom-order",
      "product/stainless-sheet-304-1-5mm",
      "cart",
      "login",
      "register",
      "forgot-password",
      "reset-password",
    ]) {
      const route = "/" + locale + (path ? "/" + path : "");
      const response = await page.goto(base + route, { waitUntil: "load" });
      assert.equal(response.status(), 200, route);
      await page.locator("main h1").first().waitFor({ timeout: 5000 });
      if (["", "catalog", "about", "contact", "custom-order"].includes(path) || path.startsWith("product/")) {
        assert.equal(
          await page.locator("link[rel=canonical]").getAttribute("href"),
          "https://steel.rmmz.ir" + route,
        );
        assert.equal(await page.locator("link[hreflang]").count(), 4);
        assert.ok(await page.locator("meta[name=description]").getAttribute("content"));
      }
      for (const width of [360, 768, 1366]) {
        await page.setViewportSize({ width, height: 850 });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
          errors.add(route + " overflow " + width);
        if (["about", "contact", "catalog", "custom-order", ""].includes(path))
          await page.screenshot({
            path: output + "/" + locale + "-" + (path || "home") + "-" + width + ".png",
            animations: "disabled",
          });
        count++;
      }
      if (process.env.STOREFRONT_AXE === "1") {
        await page.addScriptTag({ path: createRequire(import.meta.url).resolve("axe-core/axe.min.js") });
        const issues = await page.evaluate(async () =>
          (
            await window.axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })
          ).violations.map((v) => v.id + " " + v.nodes[0].target.join(" ")),
        );
        for (const issue of issues) errors.add(route + " " + issue);
      }
    }
    console.log("Checked", locale);
  }
  console.log(count, "viewport checks");
  // The Persian specifications link used to wrap after web fonts loaded.
  for (let pass = 0; pass < 5; pass++) {
    const tablet = await browser.newPage({ viewport: { width: 768, height: 1024 }, reducedMotion: "reduce" });
    await tablet.addInitScript(() => {
      window.productShift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.productShift += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    const response = await tablet.goto(base + "/fa/product/stainless-sheet-304-1-5mm", {
      waitUntil: "networkidle",
    });
    assert.equal(response.status(), 200);
    await tablet.evaluate(() => document.fonts.ready);
    const shift = await tablet.evaluate(() => window.productShift);
    console.log("Persian tablet layout shift", shift);
    if (shift > 0.1) errors.add("Persian tablet layout shift " + shift);
    if (!pass) await tablet.screenshot({ path: output + "/fa-product-768.png" });
    await tablet.close();
  }
  assert.deepEqual([...errors], []);
} finally {
  await browser.close();
}
